import crypto from 'crypto';
import prisma from './prisma';

const WEBHOOK_SECRET = process.env.WEBHOOK_SECRET || 'default-webhook-secret';
const WEBHOOK_TIMEOUT = parseInt(process.env.WEBHOOK_TIMEOUT_MS || '5000', 10);

export type WebhookEvent =
  | 'order.created'
  | 'order.paid'
  | 'order.cancelled'
  | 'order.status_changed'
  | 'cash_register.closed';

export function generateWebhookSignature(payload: string, secret: string): string {
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
}

export function verifyWebhookSignature(
  payload: string,
  signature: string,
  secret: string = WEBHOOK_SECRET
): boolean {
  const expected = generateWebhookSignature(payload, secret);
  return crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected));
}

export async function triggerWebhook(event: WebhookEvent, data: Record<string, unknown>) {
  const endpoints = await prisma.webhookEndpoint.findMany({
    where: {
      isActive: true,
    },
  });

  const relevantEndpoints = endpoints.filter((ep) => {
    const events = ep.events as string[];
    return events.includes(event) || events.includes('*');
  });

  for (const endpoint of relevantEndpoints) {
    const payload = JSON.stringify({ event, data, timestamp: new Date().toISOString() });
    const signature = generateWebhookSignature(payload, endpoint.secret);

    try {
      const controller = new AbortController();
      const timeout = setTimeout(() => controller.abort(), WEBHOOK_TIMEOUT);

      const response = await fetch(endpoint.url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Webhook-Signature': signature,
          'X-Webhook-Event': event,
        },
        body: payload,
        signal: controller.signal,
      });

      clearTimeout(timeout);

      await prisma.webhookLog.create({
        data: {
          endpointId: endpoint.id,
          direction: 'outgoing',
          event,
          payload: JSON.parse(payload),
          statusCode: response.status,
          success: response.ok,
          response: { status: response.status, statusText: response.statusText },
        },
      });
    } catch (error) {
      await prisma.webhookLog.create({
        data: {
          endpointId: endpoint.id,
          direction: 'outgoing',
          event,
          payload: JSON.parse(payload),
          success: false,
          error: error instanceof Error ? error.message : 'Unknown error',
        },
      });
    }
  }
}
