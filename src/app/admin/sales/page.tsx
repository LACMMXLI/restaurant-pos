'use client';

import { useState, useEffect, useCallback } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Button from '@/components/ui/Button';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { CURRENCY_SYMBOL, ORDER_STATUS_LABELS, ORDER_STATUS_COLORS } from '@/config/constants';
import { BarChart3, DollarSign, ShoppingBag, TrendingUp, Calendar } from 'lucide-react';
import toast from 'react-hot-toast';

interface SalesData {
  summary: {
    totalSales: number;
    totalOrders: number;
    averageTicket: number;
  };
  topProducts: { name: string; quantity: number; revenue: number }[];
  salesByPaymentMethod: { method: string; total: number; count: number }[];
  salesByHour: { hour: number; total: number; count: number }[];
  orders: Array<{
    id: number;
    orderNumber: string;
    status: string;
    total: number;
    createdAt: string;
    user: { firstName: string; lastName: string };
    payments: Array<{ paymentMethod: { name: string }; amount: number }>;
  }>;
}

export default function SalesPage() {
  const [salesData, setSalesData] = useState<SalesData | null>(null);
  const [loading, setLoading] = useState(true);
  const [period, setPeriod] = useState('today');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  const fetchData = useCallback(async () => {
    setLoading(true);
    try {
      let url = `/api/sales?period=${period}`;
      if (dateFrom && dateTo) {
        url = `/api/sales?dateFrom=${dateFrom}&dateTo=${dateTo}`;
      }
      const res = await fetch(url);
      if (res.ok) {
        const data = await res.json();
        setSalesData(data.data);
      }
    } catch {
      toast.error('Error al cargar ventas');
    } finally {
      setLoading(false);
    }
  }, [period, dateFrom, dateTo]);

  useEffect(() => { fetchData(); }, [fetchData]);

  return (
    <AppLayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Reporte de Ventas</h1>
            <p className="text-gray-500 text-sm mt-1">Consulta y analiza las ventas del negocio</p>
          </div>
        </div>

        {/* Filters */}
        <Card className="mb-6">
          <div className="flex flex-wrap items-end gap-4">
            <div className="flex gap-2">
              {['today', 'week', 'month'].map((p) => (
                <Button
                  key={p}
                  variant={period === p && !dateFrom ? 'primary' : 'secondary'}
                  size="sm"
                  onClick={() => { setPeriod(p); setDateFrom(''); setDateTo(''); }}
                >
                  {p === 'today' ? 'Hoy' : p === 'week' ? 'Semana' : 'Mes'}
                </Button>
              ))}
            </div>
            <div className="flex items-end gap-2">
              <div>
                <label className="block text-xs text-gray-500 mb-1">Desde</label>
                <input type="date" value={dateFrom} onChange={(e) => setDateFrom(e.target.value)} className="border rounded-lg px-3 py-1.5 text-sm" />
              </div>
              <div>
                <label className="block text-xs text-gray-500 mb-1">Hasta</label>
                <input type="date" value={dateTo} onChange={(e) => setDateTo(e.target.value)} className="border rounded-lg px-3 py-1.5 text-sm" />
              </div>
              {dateFrom && dateTo && (
                <Button size="sm" onClick={fetchData}>
                  <Calendar className="w-4 h-4 mr-1" />Filtrar
                </Button>
              )}
            </div>
          </div>
        </Card>

        {loading ? <LoadingSpinner /> : salesData && (
          <>
            {/* Stats Cards */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6">
              <div className="stat-card">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-green-100 rounded-lg flex items-center justify-center">
                    <DollarSign className="w-5 h-5 text-green-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Ventas Totales</p>
                    <p className="text-2xl font-bold text-gray-900">{CURRENCY_SYMBOL}{salesData.summary.totalSales.toFixed(2)}</p>
                  </div>
                </div>
              </div>
              <div className="stat-card">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-blue-100 rounded-lg flex items-center justify-center">
                    <ShoppingBag className="w-5 h-5 text-blue-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Órdenes</p>
                    <p className="text-2xl font-bold text-gray-900">{salesData.summary.totalOrders}</p>
                  </div>
                </div>
              </div>
              <div className="stat-card">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-purple-100 rounded-lg flex items-center justify-center">
                    <TrendingUp className="w-5 h-5 text-purple-600" />
                  </div>
                  <div>
                    <p className="text-sm text-gray-500">Ticket Promedio</p>
                    <p className="text-2xl font-bold text-gray-900">{CURRENCY_SYMBOL}{salesData.summary.averageTicket.toFixed(2)}</p>
                  </div>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
              {/* Top Products */}
              <Card>
                <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                  <BarChart3 className="w-5 h-5 text-primary-600" />
                  Productos Más Vendidos
                </h3>
                {salesData.topProducts.length > 0 ? (
                  <div className="space-y-3">
                    {salesData.topProducts.map((p, i) => (
                      <div key={i} className="flex items-center justify-between">
                        <div className="flex items-center gap-3">
                          <span className="w-6 h-6 bg-gray-100 rounded-full flex items-center justify-center text-xs font-medium">{i + 1}</span>
                          <div>
                            <p className="text-sm font-medium text-gray-900">{p.name}</p>
                            <p className="text-xs text-gray-500">{p.quantity} vendidos</p>
                          </div>
                        </div>
                        <span className="text-sm font-semibold">{CURRENCY_SYMBOL}{p.revenue.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-sm text-gray-400">Sin datos</p>}
              </Card>

              {/* Payment Methods */}
              <Card>
                <h3 className="text-lg font-semibold text-gray-900 mb-4">Ventas por Método de Pago</h3>
                {salesData.salesByPaymentMethod.length > 0 ? (
                  <div className="space-y-3">
                    {salesData.salesByPaymentMethod.map((m, i) => (
                      <div key={i} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                        <div>
                          <p className="text-sm font-medium text-gray-900">{m.method}</p>
                          <p className="text-xs text-gray-500">{m.count} transacciones</p>
                        </div>
                        <span className="text-sm font-semibold">{CURRENCY_SYMBOL}{m.total.toFixed(2)}</span>
                      </div>
                    ))}
                  </div>
                ) : <p className="text-sm text-gray-400">Sin datos</p>}
              </Card>
            </div>

            {/* Orders Table */}
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4">Historial de Órdenes</h3>
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b bg-gray-50">
                      <th className="text-left px-4 py-3 font-medium text-gray-600"># Orden</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600">Fecha</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600">Cajero</th>
                      <th className="text-center px-4 py-3 font-medium text-gray-600">Estado</th>
                      <th className="text-left px-4 py-3 font-medium text-gray-600">Pago</th>
                      <th className="text-right px-4 py-3 font-medium text-gray-600">Total</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y">
                    {salesData.orders.map((order) => (
                      <tr key={order.id} className="hover:bg-gray-50">
                        <td className="px-4 py-3 font-medium text-gray-900">#{order.orderNumber}</td>
                        <td className="px-4 py-3 text-gray-600 text-xs">{new Date(order.createdAt).toLocaleString('es-MX')}</td>
                        <td className="px-4 py-3 text-gray-600">{order.user.firstName} {order.user.lastName}</td>
                        <td className="px-4 py-3 text-center">
                          <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium ${ORDER_STATUS_COLORS[order.status] || ''}`}>
                            {ORDER_STATUS_LABELS[order.status] || order.status}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-gray-600 text-xs">
                          {order.payments.map((p) => p.paymentMethod.name).join(', ') || '-'}
                        </td>
                        <td className="px-4 py-3 text-right font-semibold">{CURRENCY_SYMBOL}{Number(order.total).toFixed(2)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {salesData.orders.length === 0 && (
                  <div className="text-center py-12 text-gray-400">No hay ventas en el periodo seleccionado</div>
                )}
              </div>
            </Card>
          </>
        )}
      </div>
    </AppLayout>
  );
}
