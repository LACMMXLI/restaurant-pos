import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest, requireRole } from '@/middleware/auth-guard';
import { updateConfigSchema } from '@/lib/validations';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const configs = await prisma.businessConfig.findMany({
      orderBy: { key: 'asc' },
    });

    return successResponse(configs);
  } catch (error) {
    console.error('Get config error:', error);
    return errorResponse('Internal server error', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const roleError = requireRole(auth.user, ['admin']);
    if (roleError) return roleError;

    const body = await request.json();
    const validation = updateConfigSchema.safeParse(body);

    if (!validation.success) {
      return errorResponse('Validation failed', 400,
        validation.error.flatten().fieldErrors as Record<string, string[]>);
    }

    const config = await prisma.businessConfig.upsert({
      where: { key: validation.data.key },
      create: validation.data,
      update: { value: validation.data.value, type: validation.data.type },
    });

    return successResponse(config);
  } catch (error) {
    console.error('Update config error:', error);
    return errorResponse('Internal server error', 500);
  }
}
