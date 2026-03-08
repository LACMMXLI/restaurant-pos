'use client';

import { useState, useEffect, useCallback } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Button from '@/components/ui/Button';
import Badge from '@/components/ui/Badge';
import Modal from '@/components/ui/Modal';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import { useCart } from '@/hooks/useCart';
import { CURRENCY_SYMBOL, ORDER_TYPE_LABELS } from '@/config/constants';
import {
  ShoppingCart,
  Plus,
  Minus,
  Trash2,
  CreditCard,
  Banknote,
  Receipt,
  Search,
  X,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface Product {
  id: number;
  name: string;
  price: number;
  description: string | null;
  image: string | null;
  category: { id: number; name: string; color: string | null };
  inStock: boolean;
}

interface Category {
  id: number;
  name: string;
  color: string | null;
  icon: string | null;
}

interface PaymentMethodType {
  id: number;
  name: string;
}

export default function POSPage() {
  const [products, setProducts] = useState<Product[]>([]);
  const [categories, setCategories] = useState<Category[]>([]);
  const [paymentMethods, setPaymentMethods] = useState<PaymentMethodType[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<number | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [showTicketModal, setShowTicketModal] = useState(false);
  const [selectedPaymentMethod, setSelectedPaymentMethod] = useState<number>(1);
  const [receivedAmount, setReceivedAmount] = useState('');
  const [processing, setProcessing] = useState(false);
  const [lastOrder, setLastOrder] = useState<Record<string, unknown> | null>(null);

  const cart = useCart();

  const fetchData = useCallback(async () => {
    try {
      const [prodRes, catRes] = await Promise.all([
        fetch('/api/products?active=true&limit=200'),
        fetch('/api/categories?active=true'),
      ]);

      if (prodRes.ok) {
        const prodData = await prodRes.json();
        setProducts(prodData.data.map((p: Record<string, unknown>) => ({
          ...p,
          price: Number(p.price),
        })));
      }

      if (catRes.ok) {
        const catData = await catRes.json();
        setCategories(catData.data);
      }

      // Payment methods are seeded - hardcode fallback
      setPaymentMethods([
        { id: 1, name: 'Efectivo' },
        { id: 2, name: 'Tarjeta de Débito' },
        { id: 3, name: 'Tarjeta de Crédito' },
        { id: 4, name: 'Transferencia' },
      ]);
    } catch {
      toast.error('Error al cargar datos');
    }
  }, []);

  useEffect(() => {
    fetchData();
  }, [fetchData]);

  const filteredProducts = products.filter((p) => {
    const matchesCategory = !selectedCategory || p.category.id === selectedCategory;
    const matchesSearch = !searchQuery || p.name.toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch && p.inStock;
  });

  const handlePayment = async () => {
    if (cart.items.length === 0) return;
    setProcessing(true);

    try {
      // Create order
      const orderRes = await fetch('/api/orders', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          type: cart.orderType,
          notes: cart.notes,
          customerId: cart.customerId,
          items: cart.items.map((i) => ({
            productId: i.productId,
            quantity: i.quantity,
            notes: i.notes,
          })),
        }),
      });

      if (!orderRes.ok) {
        const err = await orderRes.json();
        throw new Error(err.error || 'Error al crear orden');
      }

      const orderData = await orderRes.json();
      const order = orderData.data;

      // Process payment
      const received = parseFloat(receivedAmount) || cart.total;
      const payRes = await fetch('/api/payments', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          orderId: order.id,
          paymentMethodId: selectedPaymentMethod,
          amount: cart.total,
          receivedAmount: received,
        }),
      });

      if (!payRes.ok) {
        const err = await payRes.json();
        throw new Error(err.error || 'Error al procesar pago');
      }

      const payData = await payRes.json();

      setLastOrder({
        ...order,
        payment: payData.data,
        changeAmount: received - cart.total > 0 ? received - cart.total : 0,
      });

      cart.clearCart();
      setShowPaymentModal(false);
      setShowTicketModal(true);
      setReceivedAmount('');
      toast.success(`Orden #${order.orderNumber} completada`);
    } catch (err) {
      toast.error(err instanceof Error ? err.message : 'Error al procesar');
    } finally {
      setProcessing(false);
    }
  };

  const changeAmount = (parseFloat(receivedAmount) || 0) - cart.total;

  return (
    <AppLayout>
      <div className="flex h-screen">
        {/* Left: Products */}
        <div className="flex-1 flex flex-col overflow-hidden">
          {/* Header */}
          <div className="bg-white border-b px-4 py-3">
            <div className="flex items-center gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
                <input
                  type="text"
                  placeholder="Buscar producto..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full pl-10 pr-4 py-2 border border-gray-300 rounded-lg focus:ring-2 focus:ring-primary-500 focus:border-primary-500 text-sm"
                />
                {searchQuery && (
                  <button onClick={() => setSearchQuery('')} className="absolute right-3 top-1/2 -translate-y-1/2">
                    <X className="w-4 h-4 text-gray-400" />
                  </button>
                )}
              </div>
              <Select
                value={cart.orderType}
                onChange={(e) => cart.setOrderType(e.target.value as 'DINE_IN' | 'TAKEOUT' | 'DELIVERY')}
                options={Object.entries(ORDER_TYPE_LABELS).map(([v, l]) => ({ value: v, label: l }))}
                className="w-40 text-sm"
              />
            </div>
          </div>

          {/* Categories */}
          <div className="bg-white border-b px-4 py-2 flex gap-2 overflow-x-auto">
            <button
              onClick={() => setSelectedCategory(null)}
              className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors btn-touch ${
                !selectedCategory ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
              }`}
            >
              Todos
            </button>
            {categories.map((cat) => (
              <button
                key={cat.id}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-4 py-2 rounded-lg text-sm font-medium whitespace-nowrap transition-colors btn-touch ${
                  selectedCategory === cat.id ? 'bg-primary-600 text-white' : 'bg-gray-100 text-gray-700 hover:bg-gray-200'
                }`}
              >
                {cat.name}
              </button>
            ))}
          </div>

          {/* Product Grid */}
          <div className="flex-1 overflow-y-auto p-4">
            <div className="pos-grid">
              {filteredProducts.map((product) => (
                <button
                  key={product.id}
                  onClick={() => cart.addItem({ id: product.id, name: product.name, price: product.price })}
                  className="bg-white rounded-xl border border-gray-200 p-4 hover:border-primary-400 hover:shadow-md transition-all text-left btn-touch active:scale-95"
                >
                  <div className="text-xs text-gray-500 mb-1">{product.category.name}</div>
                  <div className="font-medium text-gray-900 text-sm leading-tight mb-2 line-clamp-2">
                    {product.name}
                  </div>
                  <div className="text-lg font-bold text-primary-600">
                    {CURRENCY_SYMBOL}{product.price.toFixed(2)}
                  </div>
                </button>
              ))}
              {filteredProducts.length === 0 && (
                <div className="col-span-full text-center py-12 text-gray-400">
                  No se encontraron productos
                </div>
              )}
            </div>
          </div>
        </div>

        {/* Right: Cart */}
        <div className="w-96 bg-white border-l flex flex-col">
          {/* Cart Header */}
          <div className="px-4 py-3 border-b flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShoppingCart className="w-5 h-5 text-primary-600" />
              <h2 className="font-semibold text-gray-900">Orden Actual</h2>
            </div>
            {cart.items.length > 0 && (
              <Badge variant="info">{cart.itemCount} items</Badge>
            )}
          </div>

          {/* Cart Items */}
          <div className="flex-1 overflow-y-auto">
            {cart.items.length === 0 ? (
              <div className="flex flex-col items-center justify-center h-full text-gray-400">
                <ShoppingCart className="w-12 h-12 mb-3 opacity-50" />
                <p className="text-sm">Agrega productos a la orden</p>
              </div>
            ) : (
              <div className="divide-y">
                {cart.items.map((item) => (
                  <div key={item.productId} className="px-4 py-3">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-medium text-gray-900 truncate">{item.name}</p>
                        <p className="text-sm text-gray-500">
                          {CURRENCY_SYMBOL}{item.price.toFixed(2)} c/u
                        </p>
                      </div>
                      <p className="text-sm font-semibold text-gray-900 whitespace-nowrap">
                        {CURRENCY_SYMBOL}{(item.price * item.quantity).toFixed(2)}
                      </p>
                    </div>
                    <div className="flex items-center gap-2 mt-2">
                      <button
                        onClick={() => cart.updateQuantity(item.productId, item.quantity - 1)}
                        className="w-8 h-8 flex items-center justify-center rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
                      >
                        <Minus className="w-4 h-4" />
                      </button>
                      <span className="w-8 text-center text-sm font-medium">{item.quantity}</span>
                      <button
                        onClick={() => cart.updateQuantity(item.productId, item.quantity + 1)}
                        className="w-8 h-8 flex items-center justify-center rounded-lg bg-gray-100 hover:bg-gray-200 transition-colors"
                      >
                        <Plus className="w-4 h-4" />
                      </button>
                      <div className="flex-1" />
                      <button
                        onClick={() => cart.removeItem(item.productId)}
                        className="w-8 h-8 flex items-center justify-center rounded-lg text-danger-500 hover:bg-danger-50 transition-colors"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Cart Summary & Pay */}
          {cart.items.length > 0 && (
            <div className="border-t bg-gray-50 p-4 space-y-3">
              <div className="space-y-1">
                <div className="flex justify-between text-sm text-gray-600">
                  <span>Subtotal</span>
                  <span>{CURRENCY_SYMBOL}{cart.subtotal.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-sm text-gray-600">
                  <span>IVA (16%)</span>
                  <span>{CURRENCY_SYMBOL}{cart.taxAmount.toFixed(2)}</span>
                </div>
                <div className="flex justify-between text-lg font-bold text-gray-900 pt-2 border-t">
                  <span>Total</span>
                  <span>{CURRENCY_SYMBOL}{cart.total.toFixed(2)}</span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="secondary"
                  onClick={cart.clearCart}
                  fullWidth
                >
                  <Trash2 className="w-4 h-4 mr-1" />
                  Limpiar
                </Button>
                <Button
                  variant="success"
                  onClick={() => setShowPaymentModal(true)}
                  fullWidth
                  size="lg"
                >
                  <Banknote className="w-4 h-4 mr-1" />
                  Cobrar
                </Button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Payment Modal */}
      <Modal
        isOpen={showPaymentModal}
        onClose={() => setShowPaymentModal(false)}
        title="Procesar Pago"
        size="lg"
      >
        <div className="space-y-4">
          <div className="bg-primary-50 rounded-lg p-4 text-center">
            <p className="text-sm text-primary-600">Total a cobrar</p>
            <p className="text-3xl font-bold text-primary-700">{CURRENCY_SYMBOL}{cart.total.toFixed(2)}</p>
          </div>

          <Select
            label="Método de Pago"
            value={selectedPaymentMethod}
            onChange={(e) => setSelectedPaymentMethod(parseInt(e.target.value, 10))}
            options={paymentMethods.map((m) => ({ value: m.id, label: m.name }))}
          />

          {selectedPaymentMethod === 1 && (
            <>
              <Input
                label="Monto Recibido"
                type="number"
                step="0.01"
                min={cart.total}
                value={receivedAmount}
                onChange={(e) => setReceivedAmount(e.target.value)}
                placeholder={cart.total.toFixed(2)}
              />
              {changeAmount > 0 && (
                <div className="bg-success-50 rounded-lg p-4 text-center">
                  <p className="text-sm text-green-600">Cambio</p>
                  <p className="text-2xl font-bold text-green-700">{CURRENCY_SYMBOL}{changeAmount.toFixed(2)}</p>
                </div>
              )}

              <div className="grid grid-cols-3 gap-2">
                {[50, 100, 200, 500, 1000].map((amount) => (
                  <Button
                    key={amount}
                    variant="outline"
                    size="lg"
                    onClick={() => setReceivedAmount(amount.toString())}
                    className="btn-touch"
                  >
                    {CURRENCY_SYMBOL}{amount}
                  </Button>
                ))}
                <Button
                  variant="outline"
                  size="lg"
                  onClick={() => setReceivedAmount(cart.total.toFixed(2))}
                  className="btn-touch"
                >
                  Exacto
                </Button>
              </div>
            </>
          )}

          <div className="flex gap-3 pt-2">
            <Button variant="secondary" onClick={() => setShowPaymentModal(false)} fullWidth>
              Cancelar
            </Button>
            <Button
              variant="success"
              onClick={handlePayment}
              loading={processing}
              fullWidth
              size="lg"
              disabled={selectedPaymentMethod === 1 && parseFloat(receivedAmount) > 0 && parseFloat(receivedAmount) < cart.total}
            >
              <CreditCard className="w-4 h-4 mr-2" />
              Confirmar Pago
            </Button>
          </div>
        </div>
      </Modal>

      {/* Ticket Modal */}
      <Modal
        isOpen={showTicketModal}
        onClose={() => setShowTicketModal(false)}
        title="Ticket de Venta"
        size="md"
      >
        {lastOrder && (
          <div className="ticket-print">
            <div className="text-center mb-4">
              <h3 className="font-bold text-lg">Restaurant POS</h3>
              <p className="text-sm text-gray-500">Ticket de Venta</p>
            </div>
            <div className="text-sm space-y-1 mb-4">
              <p><span className="font-medium">Orden:</span> #{(lastOrder as Record<string, unknown>).orderNumber as string}</p>
              <p><span className="font-medium">Fecha:</span> {new Date().toLocaleString('es-MX')}</p>
            </div>
            <div className="border-t border-b py-2 mb-2">
              {((lastOrder as Record<string, unknown>).items as Array<Record<string, unknown>>)?.map((item: Record<string, unknown>, i: number) => (
                <div key={i} className="flex justify-between text-sm py-1">
                  <span>{item.quantity as number}x {item.productName as string}</span>
                  <span>{CURRENCY_SYMBOL}{Number(item.subtotal).toFixed(2)}</span>
                </div>
              ))}
            </div>
            <div className="text-sm space-y-1">
              <div className="flex justify-between">
                <span>Subtotal:</span>
                <span>{CURRENCY_SYMBOL}{Number((lastOrder as Record<string, unknown>).subtotal).toFixed(2)}</span>
              </div>
              <div className="flex justify-between">
                <span>IVA:</span>
                <span>{CURRENCY_SYMBOL}{Number((lastOrder as Record<string, unknown>).taxAmount).toFixed(2)}</span>
              </div>
              <div className="flex justify-between font-bold text-base border-t pt-1">
                <span>Total:</span>
                <span>{CURRENCY_SYMBOL}{Number((lastOrder as Record<string, unknown>).total).toFixed(2)}</span>
              </div>
              {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
              {(lastOrder as any).changeAmount && Number((lastOrder as any).changeAmount) > 0 && (
                <div className="flex justify-between text-green-600">
                  <span>Cambio:</span>
                  {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                  <span>{CURRENCY_SYMBOL}{Number((lastOrder as any).changeAmount).toFixed(2)}</span>
                </div>
              )}
            </div>
            <div className="text-center mt-4 text-xs text-gray-400">
              Gracias por su compra
            </div>
          </div>
        )}
        <div className="flex gap-3 mt-4 no-print">
          <Button variant="secondary" onClick={() => setShowTicketModal(false)} fullWidth>
            Cerrar
          </Button>
          <Button
            variant="primary"
            onClick={() => window.print()}
            fullWidth
          >
            <Receipt className="w-4 h-4 mr-2" />
            Imprimir Ticket
          </Button>
        </div>
      </Modal>
    </AppLayout>
  );
}
