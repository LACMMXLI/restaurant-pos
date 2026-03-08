import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest, requireRole } from '@/middleware/auth-guard';
import { updateUserSchema } from '@/lib/validations';
import { hashPassword } from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const roleError = requireRole(auth.user, ['admin', 'supervisor']);
    if (roleError) return roleError;

    const { id } = await params;
    const user = await prisma.user.findUnique({
      where: { id: parseInt(id, 10) },
      select: {
        id: true,
        username: true,
        email: true,
        firstName: true,
        lastName: true,
        roleId: true,
        role: true,
        branch: true,
        isActive: true,
        lastLogin: true,
        createdAt: true,
      },
    });

    if (!user) {
      return errorResponse('User not found', 404);
    }

    return successResponse(user);
  } catch (error) {
    console.error('Get user error:', error);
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

    const roleError = requireRole(auth.user, ['admin']);
    if (roleError) return roleError;

    const { id } = await params;
    const body = await request.json();
    const validation = updateUserSchema.safeParse(body);

    if (!validation.success) {
      return errorResponse('Validation failed', 400,
        validation.error.flatten().fieldErrors as Record<string, string[]>);
    }

    const updateData: Record<string, unknown> = { ...validation.data };
    if (validation.data.password) {
      updateData.password = await hashPassword(validation.data.password);
    }

    const user = await prisma.user.update({
      where: { id: parseInt(id, 10) },
      data: updateData,
      select: {
        id: true,
        username: true,
        email: true,
        firstName: true,
        lastName: true,
        roleId: true,
        role: { select: { id: true, name: true } },
        isActive: true,
        createdAt: true,
      },
    });

    return successResponse(user);
  } catch (error) {
    console.error('Update user error:', error);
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
    await prisma.user.update({
      where: { id: parseInt(id, 10) },
      data: { isActive: false },
    });

    return successResponse({ message: 'User deactivated' });
  } catch (error) {
    console.error('Delete user error:', error);
    return errorResponse('Internal server error', 500);
  }
}
