import crypto from 'crypto';
import prisma from './prisma';

export function generateApiKey(): string {
  return crypto.randomBytes(32).toString('hex');
}

export function generateApiSecret(): string {
  return crypto.randomBytes(64).toString('hex');
}

export async function validateApiKey(apiKey: string): Promise<{
  valid: boolean;
  keyRecord?: {
    id: number;
    name: string;
    permissions: unknown;
  };
}> {
  const keyRecord = await prisma.apiKey.findUnique({
    where: { key: apiKey },
  });

  if (!keyRecord) {
    return { valid: false };
  }

  if (!keyRecord.isActive) {
    return { valid: false };
  }

  if (keyRecord.expiresAt && keyRecord.expiresAt < new Date()) {
    return { valid: false };
  }

  // Update last used timestamp
  await prisma.apiKey.update({
    where: { id: keyRecord.id },
    data: { lastUsedAt: new Date() },
  });

  return {
    valid: true,
    keyRecord: {
      id: keyRecord.id,
      name: keyRecord.name,
      permissions: keyRecord.permissions,
    },
  };
}
