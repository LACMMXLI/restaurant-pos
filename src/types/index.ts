import { Decimal } from '@prisma/client/runtime/library';

// Re-export Prisma enums for convenience
export type { OrderStatus, OrderType, PaymentStatus, CashRegisterStatus, CashMovementType } from '@prisma/client';

export interface CartItem {
  productId: number;
  name: string;
  price: number;
  quantity: number;
  notes?: string;
}

export interface CartState {
  items: CartItem[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
  orderType: 'DINE_IN' | 'TAKEOUT' | 'DELIVERY';
  notes: string;
  customerId?: number;
}

export interface SalesSummary {
  totalSales: number;
  totalOrders: number;
  averageTicket: number;
  topProducts: { name: string; quantity: number; revenue: number }[];
  salesByPaymentMethod: { method: string; total: number; count: number }[];
  salesByHour: { hour: number; total: number; count: number }[];
}

export interface DashboardStats {
  todaySales: number;
  todayOrders: number;
  activeOrders: number;
  averageTicket: number;
  monthlySales: number;
  monthlyOrders: number;
}

export interface TicketData {
  businessName: string;
  businessAddress: string;
  businessPhone: string;
  orderNumber: string;
  date: string;
  cashier: string;
  items: {
    name: string;
    quantity: number;
    unitPrice: number;
    subtotal: number;
  }[];
  subtotal: number;
  taxAmount: number;
  discountAmount: number;
  total: number;
  paymentMethod: string;
  receivedAmount?: number;
  changeAmount?: number;
}

export interface ApiKeyData {
  id: number;
  name: string;
  key: string;
  permissions: Record<string, boolean> | null;
  isActive: boolean;
  lastUsedAt: Date | null;
  expiresAt: Date | null;
  createdAt: Date;
}

export function decimalToNumber(value: Decimal | null | undefined): number {
  if (value === null || value === undefined) return 0;
  return Number(value);
}
