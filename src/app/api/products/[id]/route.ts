import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest, requireRole } from '@/middleware/auth-guard';
import { updateProductSchema } from '@/lib/validations';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const { id } = await params;
    const product = await prisma.product.findUnique({
      where: { id: parseInt(id, 10) },
      include: { category: true },
    });

    if (!product) {
      return errorResponse('Product not found', 404);
    }

    return successResponse(product);
  } catch (error) {
    console.error('Get product error:', error);
    return errorResponse('Internal server error', 500);
  }
}

export async function PUT(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const roleError = requireRole(auth.user, ['admin', 'supervisor']);
    if (roleError) return roleError;

    const { id } = await params;
    const body = await request.json();
    const validation = updateProductSchema.safeParse(body);

    if (!validation.success) {
      return errorResponse('Validation failed', 400,
        validation.error.flatten().fieldErrors as Record<string, string[]>);
    }

    const product = await prisma.product.update({
      where: { id: parseInt(id, 10) },
      data: validation.data,
      include: { category: { select: { id: true, name: true, color: true } } },
    });

    return successResponse(product);
  } catch (error) {
    console.error('Update product error:', error);
    return errorResponse('Internal server error', 500);
  }
}

export async function DELETE(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const roleError = requireRole(auth.user, ['admin']);
    if (roleError) return roleError;

    const { id } = await params;
    await prisma.product.update({
      where: { id: parseInt(id, 10) },
      data: { isActive: false },
    });

    return successResponse({ message: 'Product deactivated' });
  } catch (error) {
    console.error('Delete product error:', error);
    return errorResponse('Internal server error', 500);
  }
}
