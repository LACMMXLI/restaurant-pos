import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyToken, extractBearerToken } from '@/lib/auth';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(request: NextRequest) {
  try {
    const cookieToken = request.cookies.get('pos-token')?.value;
    const bearerToken = extractBearerToken(request.headers.get('authorization'));
    const token = cookieToken || bearerToken;

    if (!token) {
      return errorResponse('Not authenticated', 401);
    }

    const payload = verifyToken(token);
    if (!payload) {
      return errorResponse('Invalid or expired token', 401);
    }

    const user = await prisma.user.findUnique({
      where: { id: payload.userId },
      include: { role: true, branch: true },
    });

    if (!user || !user.isActive) {
      return errorResponse('User not found or inactive', 401);
    }

    return successResponse({
      id: user.id,
      username: user.username,
      email: user.email,
      firstName: user.firstName,
      lastName: user.lastName,
      role: user.role.name,
      roleId: user.roleId,
      branch: user.branch ? { id: user.branch.id, name: user.branch.name } : null,
    });
  } catch (error) {
    console.error('Auth me error:', error);
    return errorResponse('Internal server error', 500);
  }
}
