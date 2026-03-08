import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { verifyWebhookSignature } from '@/lib/webhooks';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function POST(request: NextRequest) {
  try {
    const signature = request.headers.get('x-webhook-signature');
    const event = request.headers.get('x-webhook-event') || 'unknown';

    const bodyText = await request.text();

    // Verify signature if provided
    if (signature) {
      const isValid = verifyWebhookSignature(bodyText, signature);
      if (!isValid) {
        await prisma.webhookLog.create({
          data: {
            direction: 'incoming',
            event,
            payload: JSON.parse(bodyText),
            success: false,
            error: 'Invalid signature',
            statusCode: 401,
          },
        });
        return errorResponse('Invalid webhook signature', 401);
      }
    }

    let payload;
    try {
      payload = JSON.parse(bodyText);
    } catch {
      return errorResponse('Invalid JSON payload', 400);
    }

    // Process the incoming webhook based on event type
    let result: Record<string, unknown> = { received: true };

    switch (event) {
      case 'order.create': {
        // External system creating an order
        if (payload.items && Array.isArray(payload.items)) {
          result = { message: 'Order creation webhook received', event };
        }
        break;
      }
      case 'order.update_status': {
        // External system updating order status
        if (payload.orderId && payload.status) {
          const order = await prisma.order.findFirst({
            where: {
              OR: [
                { id: typeof payload.orderId === 'number' ? payload.orderId : undefined },
                { externalId: typeof payload.orderId === 'string' ? payload.orderId : undefined },
              ],
            },
          });

          if (order) {
            await prisma.order.update({
              where: { id: order.id },
              data: { status: payload.status },
            });
            result = { message: 'Order status updated', orderId: order.id, newStatus: payload.status };
          } else {
            result = { message: 'Order not found', orderId: payload.orderId };
          }
        }
        break;
      }
      case 'sync.products': {
        result = { message: 'Product sync webhook received', event };
        break;
      }
      default: {
        result = { message: 'Webhook event received', event };
      }
    }

    // Log the incoming webhook
    await prisma.webhookLog.create({
      data: {
        direction: 'incoming',
        event,
        payload,
        response: result as unknown as Record<string, string>,
        success: true,
        statusCode: 200,
      },
    });

    return successResponse(result);
  } catch (error) {
    console.error('Incoming webhook error:', error);

    // Try to log the error
    try {
      await prisma.webhookLog.create({
        data: {
          direction: 'incoming',
          event: 'error',
          payload: { error: 'Failed to process' },
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
          statusCode: 500,
        },
      });
    } catch {
      // Ignore logging errors
    }

    return errorResponse('Internal server error', 500);
  }
}
