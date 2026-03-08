import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest, requireRole } from '@/middleware/auth-guard';
import { openCashRegisterSchema, closeCashRegisterSchema, cashMovementSchema } from '@/lib/validations';
import { successResponse, errorResponse } from '@/lib/api-response';
import { triggerWebhook } from '@/lib/webhooks';

export async function GET(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const status = searchParams.get('status');
    const current = searchParams.get('current') === 'true';

    if (current && auth.user) {
      const register = await prisma.cashRegister.findFirst({
        where: { userId: auth.user.userId, status: 'OPEN' },
        include: {
          movements: { orderBy: { createdAt: 'desc' } },
          user: { select: { firstName: true, lastName: true } },
        },
      });
      return successResponse(register);
    }

    const where: Record<string, unknown> = {};
    if (status) where.status = status;

    const registers = await prisma.cashRegister.findMany({
      where,
      include: {
        user: { select: { id: true, firstName: true, lastName: true } },
        _count: { select: { movements: true } },
      },
      orderBy: { openedAt: 'desc' },
      take: 50,
    });

    return successResponse(registers);
  } catch (error) {
    console.error('Get cash registers error:', error);
    return errorResponse('Internal server error', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    if (!auth.user) {
      return errorResponse('User authentication required', 401);
    }

    const body = await request.json();
    const action = body.action;

    if (action === 'open') {
      const validation = openCashRegisterSchema.safeParse(body);
      if (!validation.success) {
        return errorResponse('Validation failed', 400,
          validation.error.flatten().fieldErrors as Record<string, string[]>);
      }

      // Check if user already has an open register
      const existingOpen = await prisma.cashRegister.findFirst({
        where: { userId: auth.user.userId, status: 'OPEN' },
      });

      if (existingOpen) {
        return errorResponse('You already have an open cash register', 400);
      }

      const register = await prisma.cashRegister.create({
        data: {
          userId: auth.user.userId,
          openingAmount: validation.data.openingAmount,
          notes: validation.data.notes,
          status: 'OPEN',
        },
        include: {
          user: { select: { firstName: true, lastName: true } },
          movements: true,
        },
      });

      return successResponse(register, 201);
    }

    if (action === 'close') {
      const validation = closeCashRegisterSchema.safeParse(body);
      if (!validation.success) {
        return errorResponse('Validation failed', 400,
          validation.error.flatten().fieldErrors as Record<string, string[]>);
      }

      const openRegister = await prisma.cashRegister.findFirst({
        where: { userId: auth.user.userId, status: 'OPEN' },
        include: { movements: true },
      });

      if (!openRegister) {
        return errorResponse('No open cash register found', 400);
      }

      // Calculate expected amount
      const totalMovements = openRegister.movements.reduce((sum, m) => {
        if (m.type === 'SALE' || m.type === 'DEPOSIT') return sum + Number(m.amount);
        if (m.type === 'EXPENSE' || m.type === 'WITHDRAWAL') return sum - Number(m.amount);
        return sum;
      }, 0);

      const expectedAmount = Number(openRegister.openingAmount) + totalMovements;
      const difference = validation.data.closingAmount - expectedAmount;

      const register = await prisma.cashRegister.update({
        where: { id: openRegister.id },
        data: {
          closingAmount: validation.data.closingAmount,
          expectedAmount,
          difference,
          status: 'CLOSED',
          notes: validation.data.notes || openRegister.notes,
          closedAt: new Date(),
        },
        include: {
          user: { select: { firstName: true, lastName: true } },
          movements: { orderBy: { createdAt: 'desc' } },
        },
      });

      // Trigger webhook
      triggerWebhook('cash_register.closed', {
        registerId: register.id,
        userId: auth.user.userId,
        openingAmount: Number(register.openingAmount),
        closingAmount: Number(register.closingAmount),
        expectedAmount,
        difference,
      }).catch(console.error);

      return successResponse(register);
    }

    if (action === 'movement') {
      const validation = cashMovementSchema.safeParse(body);
      if (!validation.success) {
        return errorResponse('Validation failed', 400,
          validation.error.flatten().fieldErrors as Record<string, string[]>);
      }

      const openRegister = await prisma.cashRegister.findFirst({
        where: { userId: auth.user.userId, status: 'OPEN' },
      });

      if (!openRegister) {
        return errorResponse('No open cash register found', 400);
      }

      const movement = await prisma.cashMovement.create({
        data: {
          cashRegisterId: openRegister.id,
          userId: auth.user.userId,
          type: validation.data.type,
          amount: validation.data.amount,
          description: validation.data.description,
        },
      });

      return successResponse(movement, 201);
    }

    return errorResponse('Invalid action. Use: open, close, or movement', 400);
  } catch (error) {
    console.error('Cash register error:', error);
    return errorResponse('Internal server error', 500);
  }
}
