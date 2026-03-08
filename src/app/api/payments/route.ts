import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest } from '@/middleware/auth-guard';
import { createPaymentSchema } from '@/lib/validations';
import { successResponse, errorResponse } from '@/lib/api-response';
import { triggerWebhook } from '@/lib/webhooks';

export async function GET(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const orderId = searchParams.get('orderId');

    const where: Record<string, unknown> = {};
    if (orderId) where.orderId = parseInt(orderId, 10);

    const payments = await prisma.payment.findMany({
      where,
      include: {
        paymentMethod: true,
        order: { select: { id: true, orderNumber: true, total: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return successResponse(payments);
  } catch (error) {
    console.error('Get payments error:', error);
    return errorResponse('Internal server error', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const body = await request.json();
    const validation = createPaymentSchema.safeParse(body);

    if (!validation.success) {
      return errorResponse('Validation failed', 400,
        validation.error.flatten().fieldErrors as Record<string, string[]>);
    }

    const { orderId, paymentMethodId, amount, receivedAmount, reference } = validation.data;

    // Verify order exists and is not already paid
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: { payments: true },
    });

    if (!order) {
      return errorResponse('Order not found', 404);
    }

    if (order.status === 'CANCELLED') {
      return errorResponse('Cannot pay a cancelled order', 400);
    }

    // Calculate change for cash payments
    const changeAmount = receivedAmount ? receivedAmount - amount : 0;

    const payment = await prisma.payment.create({
      data: {
        orderId,
        paymentMethodId,
        amount,
        receivedAmount: receivedAmount || amount,
        changeAmount: changeAmount > 0 ? changeAmount : 0,
        status: 'COMPLETED',
        reference,
      },
      include: {
        paymentMethod: true,
        order: { select: { id: true, orderNumber: true, total: true } },
      },
    });

    // Update order status to COMPLETED
    await prisma.order.update({
      where: { id: orderId },
      data: { status: 'COMPLETED' },
    });

    // Record cash movement if there's an open register
    const userId = auth.user?.userId;
    if (userId) {
      const openRegister = await prisma.cashRegister.findFirst({
        where: { userId, status: 'OPEN' },
      });

      if (openRegister) {
        await prisma.cashMovement.create({
          data: {
            cashRegisterId: openRegister.id,
            userId,
            type: 'SALE',
            amount,
            description: `Venta orden #${order.orderNumber}`,
          },
        });
      }
    }

    // Trigger webhook
    triggerWebhook('order.paid', {
      orderId: order.id,
      orderNumber: order.orderNumber,
      paymentId: payment.id,
      amount: Number(payment.amount),
      paymentMethod: payment.paymentMethod.name,
    }).catch(console.error);

    return successResponse(payment, 201);
  } catch (error) {
    console.error('Create payment error:', error);
    return errorResponse('Internal server error', 500);
  }
}
