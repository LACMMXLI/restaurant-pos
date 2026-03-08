import { NextRequest } from 'next/server';
import prisma from '@/lib/prisma';
import { authenticateRequest } from '@/middleware/auth-guard';
import { successResponse, errorResponse } from '@/lib/api-response';

export async function GET(request: NextRequest) {
  try {
    const auth = await authenticateRequest(request);
    if (auth.error) return auth.error;

    const { searchParams } = new URL(request.url);
    const dateFrom = searchParams.get('dateFrom');
    const dateTo = searchParams.get('dateTo');
    const period = searchParams.get('period') || 'today';

    let startDate: Date;
    let endDate: Date;

    const now = new Date();

    if (dateFrom && dateTo) {
      startDate = new Date(dateFrom);
      endDate = new Date(dateTo + 'T23:59:59.999Z');
    } else {
      switch (period) {
        case 'week':
          startDate = new Date(now);
          startDate.setDate(now.getDate() - 7);
          startDate.setHours(0, 0, 0, 0);
          endDate = new Date(now);
          endDate.setHours(23, 59, 59, 999);
          break;
        case 'month':
          startDate = new Date(now.getFullYear(), now.getMonth(), 1);
          endDate = new Date(now);
          endDate.setHours(23, 59, 59, 999);
          break;
        default: // today
          startDate = new Date(now);
          startDate.setHours(0, 0, 0, 0);
          endDate = new Date(now);
          endDate.setHours(23, 59, 59, 999);
      }
    }

    const completedOrders = await prisma.order.findMany({
      where: {
        status: 'COMPLETED',
        createdAt: { gte: startDate, lte: endDate },
      },
      include: {
        items: true,
        payments: { include: { paymentMethod: true } },
        user: { select: { firstName: true, lastName: true } },
      },
      orderBy: { createdAt: 'desc' },
    });

    const totalSales = completedOrders.reduce((sum, o) => sum + Number(o.total), 0);
    const totalOrders = completedOrders.length;
    const averageTicket = totalOrders > 0 ? totalSales / totalOrders : 0;

    // Top products
    const productMap = new Map<string, { name: string; quantity: number; revenue: number }>();
    for (const order of completedOrders) {
      for (const item of order.items) {
        const existing = productMap.get(item.productName) || { name: item.productName, quantity: 0, revenue: 0 };
        existing.quantity += item.quantity;
        existing.revenue += Number(item.subtotal);
        productMap.set(item.productName, existing);
      }
    }
    const topProducts = Array.from(productMap.values())
      .sort((a, b) => b.revenue - a.revenue)
      .slice(0, 10);

    // Sales by payment method
    const methodMap = new Map<string, { method: string; total: number; count: number }>();
    for (const order of completedOrders) {
      for (const payment of order.payments) {
        const name = payment.paymentMethod.name;
        const existing = methodMap.get(name) || { method: name, total: 0, count: 0 };
        existing.total += Number(payment.amount);
        existing.count += 1;
        methodMap.set(name, existing);
      }
    }
    const salesByPaymentMethod = Array.from(methodMap.values());

    // Sales by hour
    const hourMap = new Map<number, { hour: number; total: number; count: number }>();
    for (const order of completedOrders) {
      const hour = new Date(order.createdAt).getHours();
      const existing = hourMap.get(hour) || { hour, total: 0, count: 0 };
      existing.total += Number(order.total);
      existing.count += 1;
      hourMap.set(hour, existing);
    }
    const salesByHour = Array.from(hourMap.values()).sort((a, b) => a.hour - b.hour);

    return successResponse({
      summary: {
        totalSales: Math.round(totalSales * 100) / 100,
        totalOrders,
        averageTicket: Math.round(averageTicket * 100) / 100,
      },
      topProducts,
      salesByPaymentMethod,
      salesByHour,
      orders: completedOrders,
      period: { from: startDate, to: endDate },
    });
  } catch (error) {
    console.error('Get sales error:', error);
    return errorResponse('Internal server error', 500);
  }
}
