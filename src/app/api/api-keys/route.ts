import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest, requireRole } from '@/middleware/auth-guard';
import { createApiKeySchema } from '@/lib/validations';
import { generateApiKey, generateApiSecret } from '@/lib/api-keys';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const roleError = requireRole(auth.user, ['admin']);
    if (roleError) return roleError;

    const apiKeys = await prisma.apiKey.findMany({
      select: {
        id: true,
        name: true,
        key: true,
        permissions: true,
        isActive: true,
        lastUsedAt: true,
        expiresAt: true,
        createdAt: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return successResponse(apiKeys);
  } catch (error) {
    console.error('Get API keys error:', error);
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
    const validation = createApiKeySchema.safeParse(body);

    if (!validation.success) {
      return errorResponse('Validation failed', 400,
        validation.error.flatten().fieldErrors as Record<string, string[]>);
    }

    const key = generateApiKey();
    const secret = generateApiSecret();

    const apiKey = await prisma.apiKey.create({
      data: {
        name: validation.data.name,
        key,
        secret,
        permissions: validation.data.permissions || {},
        expiresAt: validation.data.expiresAt ? new Date(validation.data.expiresAt) : null,
      },
    });

    // Only return the secret once on creation
    return successResponse({
      id: apiKey.id,
      name: apiKey.name,
      key: apiKey.key,
      secret,
      message: 'Save the secret now. It will not be shown again.',
    }, 201);
  } catch (error) {
    console.error('Create API key error:', error);
    return errorResponse('Internal server error', 500);
  }
}
