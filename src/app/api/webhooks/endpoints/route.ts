import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest, requireRole } from '@/middleware/auth-guard';
import { webhookEndpointSchema } from '@/lib/validations';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const roleError = requireRole(auth.user, ['admin']);
    if (roleError) return roleError;

    const endpoints = await prisma.webhookEndpoint.findMany({
      include: {
        _count: { select: { logs: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return successResponse(endpoints);
  } catch (error) {
    console.error('Get webhook endpoints error:', error);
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
    const validation = webhookEndpointSchema.safeParse(body);

    if (!validation.success) {
      return errorResponse('Validation failed', 400,
        validation.error.flatten().fieldErrors as Record<string, string[]>);
    }

    const endpoint = await prisma.webhookEndpoint.create({
      data: validation.data,
    });

    return successResponse(endpoint, 201);
  } catch (error) {
    console.error('Create webhook endpoint error:', error);
    return errorResponse('Internal server error', 500);
  }
}
