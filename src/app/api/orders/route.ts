import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest, requireRole } from '@/middleware/auth-guard';
import { createOrderSchema } from '@/lib/validations';
import { successResponse, errorResponse, paginatedResponse } from '@/lib/api-response';
import { generateOrderNumber } from '@/lib/order-number';
import { triggerWebhook } from '@/lib/webhooks';
import { TAX_RATE } from '@/config/constants';

export async function GET(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1', 10);
    const limit = parseInt(searchParams.get('limit') || '20', 10);
    const status = searchParams.get('status');
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');

    const where: Record<string, unknown> = {};
    if (status) where.status = status;
    if (dateFrom || dateTo) {
      where.createdAt = {};
      if (dateFrom) (where.createdAt as Record<string, unknown>).gte = new Date(dateFrom);
      if (dateTo) (where.createdAt as Record<string, unknown>).lte = new Date(dateTo + 'T23:59:59.999Z');
    }

    const [orders, total] = await Promise.all([
      prisma.order.findMany({
        where,
        include: {
          items: true,
          payments: { include: { paymentMethod: true } },
          user: { select: { id: true, firstName: true, lastName: true } },
          customer: { select: { id: true, name: true } },
        },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * limit,
        take: limit,
      }),
      prisma.order.count({ where }),
    ]);

    return paginatedResponse(orders, total, page, limit);
  } catch (error) {
    console.error('Get orders error:', error);
    return errorResponse('Internal server error', 500);
  }
}

export async function POST(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const body = await request.json();
    const validation = createOrderSchema.safeParse(body);

    if (!validation.success) {
      return errorResponse('Validation failed', 400,
        validation.error.flatten().fieldErrors as Record<string, string[]>);
    }

    const { items, type, notes, customerId } = validation.data;

    // Fetch products for price calculation
    const productIds = items.map((i) => i.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds }, isActive: true },
    });

    if (products.length !== productIds.length) {
      return errorResponse('One or more products not found or inactive', 400);
    }

    // Calculate totals
    let subtotal = 0;
    const orderItems = items.map((item) => {
      const product = products.find((p) => p.id === item.productId)!;
      const itemSubtotal = Number(product.price) * item.quantity;
      subtotal += itemSubtotal;
      return {
        productId: product.id,
        productName: product.name,
        quantity: item.quantity,
        unitPrice: Number(product.price),
        subtotal: itemSubtotal,
        notes: item.notes,
      };
    });

    const taxAmount = subtotal * TAX_RATE;
    const total = subtotal + taxAmount;

    const orderNumber = await generateOrderNumber();

    // Determine userId - use auth user or default to 1 for API key auth
    const userId = auth.user?.userId || 1;

    const order = await prisma.order.create({
      data: {
        orderNumber,
        status: 'PENDING',
        type: type || 'DINE_IN',
        subtotal,
        taxAmount,
        discountAmount: 0,
        total,
        notes,
        customerId,
        userId,
        items: {
          create: orderItems,
        },
      },
      include: {
        items: true,
        user: { select: { id: true, firstName: true, lastName: true } },
        customer: true,
      },
    });

    // Trigger webhook
    triggerWebhook('order.created', {
      orderId: order.id,
      orderNumber: order.orderNumber,
      total: Number(order.total),
      items: order.items.length,
      status: order.status,
    }).catch(console.error);

    return successResponse(order, 201);
  } catch (error) {
    console.error('Create order error:', error);
    return errorResponse('Internal server error', 500);
  }
}
