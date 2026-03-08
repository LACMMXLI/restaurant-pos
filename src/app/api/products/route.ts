import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest, requireRole } from '@/middleware/auth-guard';
import { createProductSchema } from '@/lib/validations';
import { successResponse, errorResponse, paginatedResponse } from '@/lib/api-response';

export async function GET(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '50', 10);
    const categoryId = searchParams.get('categoryId');
    const search = searchParams.get('search');
    const activeOnly = searchParams.get('active') !== 'false';

    const where: Record<string, unknown> = {};
    if (activeOnly) where.isActive = true;
    if (categoryId) where.categoryId = parseInt(categoryId, 10);
    if (search) {
      where.OR = [
        { name: { contains: search } },
        { sku: { contains: search } },
      ];
    }

    const [products, total] = await Promise.all([
      prisma.product.findMany({
        where,
        include: { category: { select: { id: true, name: true, color: true } } },
        orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.product.count({ where }),
    ]);

    return paginatedResponse(products, total, page, limit);
  } catch (error) {
    console.error('Get products error:', error);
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
    const validation = createProductSchema.safeParse(body);

    if (!validation.success) {
      return errorResponse('Validation failed', 400,
        validation.error.flatten().fieldErrors as Record<string, string[]>);
    }

    const product = await prisma.product.create({
      data: {
        ...validation.data,
        price: validation.data.price,
        cost: validation.data.cost || undefined,
      },
      include: { category: { select: { id: true, name: true, color: true } } },
    });

    return successResponse(product, 201);
  } catch (error) {
    console.error('Create product error:', error);
    return errorResponse('Internal server error', 500);
  }
}
