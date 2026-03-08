export const TAX_RATE = parseFloat(process.env.NEXT_PUBLIC_TAX_RATE || '0.16');
export const CURRENCY = process.env.NEXT_PUBLIC_CURRENCY || 'MXN';
export const CURRENCY_SYMBOL = process.env.NEXT_PUBLIC_CURRENCY_SYMBOL || '$';
export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME || 'Restaurant POS';

export const ORDER_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendiente',
  PREPARING: 'Preparando',
  READY: 'Listo',
  DELIVERED: 'Entregado',
  COMPLETED: 'Completado',
  CANCELLED: 'Cancelado',
};

export const ORDER_TYPE_LABELS: Record<string, string> = {
  DINE_IN: 'Para comer aquí',
  TAKEOUT: 'Para llevar',
  DELIVERY: 'Delivery',
};

export const PAYMENT_STATUS_LABELS: Record<string, string> = {
  PENDING: 'Pendiente',
  COMPLETED: 'Completado',
  REFUNDED: 'Reembolsado',
  FAILED: 'Fallido',
};

export const CASH_MOVEMENT_LABELS: Record<string, string> = {
  SALE: 'Venta',
  EXPENSE: 'Gasto',
  DEPOSIT: 'Depósito',
  WITHDRAWAL: 'Retiro',
  ADJUSTMENT: 'Ajuste',
};

export const ORDER_STATUS_COLORS: Record<string, string> = {
  PENDING: 'bg-yellow-100 text-yellow-800',
  PREPARING: 'bg-blue-100 text-blue-800',
  READY: 'bg-green-100 text-green-800',
  DELIVERED: 'bg-purple-100 text-purple-800',
  COMPLETED: 'bg-gray-100 text-gray-800',
  CANCELLED: 'bg-red-100 text-red-800',
};
