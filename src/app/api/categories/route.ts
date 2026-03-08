import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest, requireRole } from '@/middleware/auth-guard';
import { createCategorySchema } from '@/lib/validations';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const activeOnly = searchParams.get('active') !== 'false';

    const where: Record<string, unknown> = {};
    if (activeOnly) where.isActive = true;

    const categories = await prisma.category.findMany({
      where,
      include: { _count: { select: { products: true } } },
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });

    return successResponse(categories);
  } catch (error) {
    console.error('Get categories error:', error);
    return errorResponse('Internal server error', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const roleError = requireRole(auth.user, ['admin', 'supervisor']);
    if (roleError) return roleError;

    const body = await request.json();
    const validation = createCategorySchema.safeParse(body);

    if (!validation.success) {
      return errorResponse('Validation failed', 400,
        validation.error.flatten().fieldErrors as Record<string, string[]>);
    }

    const category = await prisma.category.create({
      data: validation.data,
    });

    return successResponse(category, 201);
  } catch (error) {
    console.error('Create category error:', error);
    return errorResponse('Internal server error', 500);
  }
}
