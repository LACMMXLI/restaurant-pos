import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest } from '@/middleware/auth-guard';
import { updateOrderStatusSchema } from '@/lib/validations';
import { successResponse, errorResponse } from '@/lib/api-response';
import { triggerWebhook } from '@/lib/webhooks';

export async function GET(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const { id } = await params;
    const order = await prisma.order.findUnique({
      where: { id: parseInt(id, 10) },
      include: {
        items: { include: { product: { select: { id: true, name: true, image: true } } } },
        payments: { include: { paymentMethod: true } },
        user: { select: { id: true, firstName: true, lastName: true } },
        customer: true,
        tickets: true,
      },
    });

    if (!order) {
      return errorResponse('Order not found', 404);
    }

    return successResponse(order);
  } catch (error) {
    console.error('Get order error:', error);
    return errorResponse('Internal server error', 500);
  }
}

export async function PATCH(
  request: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const { id } = await params;
    const body = await request.json();
    const validation = updateOrderStatusSchema.safeParse(body);

    if (!validation.success) {
      return errorResponse('Validation failed', 400,
        validation.error.flatten().fieldErrors as Record<string, string[]>);
    }

    const orderId = parseInt(id, 10);
    const existingOrder = await prisma.order.findUnique({ where: { id: orderId } });

    if (!existingOrder) {
      return errorResponse('Order not found', 404);
    }

    const order = await prisma.order.update({
      where: { id: orderId },
      data: { status: validation.data.status },
      include: {
        items: true,
        payments: { include: { paymentMethod: true } },
        user: { select: { id: true, firstName: true, lastName: true } },
      },
    });

    // Trigger webhooks based on status change
    const webhookEvent = validation.data.status === 'CANCELLED' ? 'order.cancelled' : 'order.status_changed';
    triggerWebhook(webhookEvent, {
      orderId: order.id,
      orderNumber: order.orderNumber,
      previousStatus: existingOrder.status,
      newStatus: order.status,
      total: Number(order.total),
    }).catch(console.error);

    return successResponse(order);
  } catch (error) {
    console.error('Update order error:', error);
    return errorResponse('Internal server error', 500);
  }
}
