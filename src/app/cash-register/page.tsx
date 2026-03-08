'use client';

import { useState, useEffect, useCallback } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import Modal from '@/components/ui/Modal';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { CURRENCY_SYMBOL, CASH_MOVEMENT_LABELS } from '@/config/constants';
import {
  Wallet,
  DoorOpen,
  DoorClosed,
  Plus,
  ArrowUpCircle,
  ArrowDownCircle,
  Clock,
  AlertTriangle,
} from 'lucide-react';
import toast from 'react-hot-toast';

interface CashRegister {
  id: number;
  openingAmount: number;
  closingAmount: number | null;
  expectedAmount: number | null;
  difference: number | null;
  status: string;
  notes: string | null;
  openedAt: string;
  closedAt: string | null;
  user: { firstName: string; lastName: string };
  movements: Array<{
    id: number;
    type: string;
    amount: number;
    description: string | null;
    createdAt: string;
  }>;
}

export default function CashRegisterPage() {
  const [currentRegister, setCurrentRegister] = useState<CashRegister | null>(null);
  const [history, setHistory] = useState<CashRegister[]>([]);
  const [loading, setLoading] = useState(true);

  const [showOpenModal, setShowOpenModal] = useState(false);
  const [showCloseModal, setShowCloseModal] = useState(false);
  const [showMovementModal, setShowMovementModal] = useState(false);

  const [openingAmount, setOpeningAmount] = useState('');
  const [closingAmount, setClosingAmount] = useState('');
  const [closingNotes, setClosingNotes] = useState('');
  const [movementType, setMovementType] = useState('DEPOSIT');
  const [movementAmount, setMovementAmount] = useState('');
  const [movementDescription, setMovementDescription] = useState('');
  const [processing, setProcessing] = useState(false);

  const fetchData = useCallback(async () => {
    try {
      const [currentRes, historyRes] = await Promise.all([
        fetch('/api/cash-register?current=true'),
        fetch('/api/cash-register'),
      ]);
      if (currentRes.ok) {
        const d = await currentRes.json();
        if (d.data) {
          setCurrentRegister({
            ...d.data,
            openingAmount: Number(d.data.openingAmount),
            closingAmount: d.data.closingAmount ? Number(d.data.closingAmount) : null,
            expectedAmount: d.data.expectedAmount ? Number(d.data.expectedAmount) : null,
            difference: d.data.difference ? Number(d.data.difference) : null,
            movements: d.data.movements?.map((m: Record<string, unknown>) => ({ ...m, amount: Number(m.amount) })) || [],
          });
        } else {
          setCurrentRegister(null);
        }
      }
      if (historyRes.ok) {
        const d = await historyRes.json();
        setHistory(d.data);
      }
    } catch {
      toast.error('Error al cargar caja');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const handleOpen = async () => {
    if (!openingAmount) { toast.error('Ingresa el monto inicial'); return; }
    setProcessing(true);
    try {
      const res = await fetch('/api/cash-register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'open', openingAmount: parseFloat(openingAmount) }),
      });
      if (res.ok) {
        toast.success('Caja abierta');
        setShowOpenModal(false);
        setOpeningAmount('');
        fetchData();
      } else { const err = await res.json(); toast.error(err.error || 'Error'); }
    } catch { toast.error('Error de conexión'); }
    finally { setProcessing(false); }
  };

  const handleClose = async () => {
    if (!closingAmount) { toast.error('Ingresa el monto final'); return; }
    setProcessing(true);
    try {
      const res = await fetch('/api/cash-register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ action: 'close', closingAmount: parseFloat(closingAmount), notes: closingNotes }),
      });
      if (res.ok) {
        toast.success('Caja cerrada');
        setShowCloseModal(false);
        setClosingAmount('');
        setClosingNotes('');
        fetchData();
      } else { const err = await res.json(); toast.error(err.error || 'Error'); }
    } catch { toast.error('Error de conexión'); }
    finally { setProcessing(false); }
  };

  const handleMovement = async () => {
    if (!movementAmount) { toast.error('Ingresa el monto'); return; }
    setProcessing(true);
    try {
      const res = await fetch('/api/cash-register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          action: 'movement',
          type: movementType,
          amount: parseFloat(movementAmount),
          description: movementDescription,
        }),
      });
      if (res.ok) {
        toast.success('Movimiento registrado');
        setShowMovementModal(false);
        setMovementAmount('');
        setMovementDescription('');
        fetchData();
      } else { const err = await res.json(); toast.error(err.error || 'Error'); }
    } catch { toast.error('Error de conexión'); }
    finally { setProcessing(false); }
  };

  const totalMovements = currentRegister?.movements.reduce((sum, m) => {
    if (m.type === 'SALE' || m.type === 'DEPOSIT') return sum + m.amount;
    if (m.type === 'EXPENSE' || m.type === 'WITHDRAWAL') return sum - m.amount;
    return sum;
  }, 0) || 0;

  const expectedTotal = (currentRegister?.openingAmount || 0) + totalMovements;

  if (loading) return <AppLayout><div className="p-6"><LoadingSpinner /></div></AppLayout>;

  return (
    <AppLayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
              <Wallet className="w-6 h-6" />
              Corte de Caja
            </h1>
          </div>
          <div className="flex gap-2">
            {!currentRegister ? (
              <Button variant="success" onClick={() => setShowOpenModal(true)}>
                <DoorOpen className="w-4 h-4 mr-2" />Abrir Caja
              </Button>
            ) : (
              <>
                <Button variant="secondary" onClick={() => setShowMovementModal(true)}>
                  <Plus className="w-4 h-4 mr-2" />Movimiento
                </Button>
                <Button variant="danger" onClick={() => setShowCloseModal(true)}>
                  <DoorClosed className="w-4 h-4 mr-2" />Cerrar Caja
                </Button>
              </>
            )}
          </div>
        </div>

        {currentRegister ? (
          <>
            {/* Current Register Summary */}
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4 mb-6">
              <div className="stat-card">
                <p className="text-sm text-gray-500">Monto Inicial</p>
                <p className="text-xl font-bold">{CURRENCY_SYMBOL}{currentRegister.openingAmount.toFixed(2)}</p>
              </div>
              <div className="stat-card">
                <p className="text-sm text-gray-500">Movimientos Netos</p>
                <p className={`text-xl font-bold ${totalMovements >= 0 ? 'text-green-600' : 'text-red-600'}`}>
                  {totalMovements >= 0 ? '+' : ''}{CURRENCY_SYMBOL}{totalMovements.toFixed(2)}
                </p>
              </div>
              <div className="stat-card">
                <p className="text-sm text-gray-500">Esperado en Caja</p>
                <p className="text-xl font-bold text-primary-600">{CURRENCY_SYMBOL}{expectedTotal.toFixed(2)}</p>
              </div>
              <div className="stat-card">
                <p className="text-sm text-gray-500">Abierta desde</p>
                <p className="text-sm font-medium">{new Date(currentRegister.openedAt).toLocaleString('es-MX')}</p>
              </div>
            </div>

            {/* Movements */}
            <Card>
              <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
                <Clock className="w-5 h-5" />
                Movimientos ({currentRegister.movements.length})
              </h3>
              <div className="space-y-2">
                {currentRegister.movements.map((m) => (
                  <div key={m.id} className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <div className="flex items-center gap-3">
                      {m.type === 'SALE' || m.type === 'DEPOSIT' ? (
                        <ArrowUpCircle className="w-5 h-5 text-green-500" />
                      ) : (
                        <ArrowDownCircle className="w-5 h-5 text-red-500" />
                      )}
                      <div>
                        <p className="text-sm font-medium">{CASH_MOVEMENT_LABELS[m.type] || m.type}</p>
                        {m.description && <p className="text-xs text-gray-500">{m.description}</p>}
                      </div>
                    </div>
                    <div className="text-right">
                      <p className={`text-sm font-semibold ${m.type === 'SALE' || m.type === 'DEPOSIT' ? 'text-green-600' : 'text-red-600'}`}>
                        {m.type === 'SALE' || m.type === 'DEPOSIT' ? '+' : '-'}{CURRENCY_SYMBOL}{m.amount.toFixed(2)}
                      </p>
                      <p className="text-xs text-gray-400">{new Date(m.createdAt).toLocaleTimeString('es-MX')}</p>
                    </div>
                  </div>
                ))}
                {currentRegister.movements.length === 0 && (
                  <p className="text-center text-gray-400 py-8">Sin movimientos aún</p>
                )}
              </div>
            </Card>
          </>
        ) : (
          <Card>
            <div className="text-center py-12">
              <Wallet className="w-16 h-16 mx-auto mb-4 text-gray-300" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">No hay caja abierta</h3>
              <p className="text-gray-500 mb-4">Abre una caja para comenzar a registrar ventas y movimientos</p>
              <Button variant="success" onClick={() => setShowOpenModal(true)}>
                <DoorOpen className="w-4 h-4 mr-2" />Abrir Caja
              </Button>
            </div>
          </Card>
        )}

        {/* History */}
        <Card className="mt-6">
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Historial de Cortes</h3>
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b bg-gray-50">
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Cajero</th>
                  <th className="text-left px-4 py-3 font-medium text-gray-600">Apertura</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Monto Inicial</th>
                  <th className="text-center px-4 py-3 font-medium text-gray-600">Estado</th>
                  <th className="text-right px-4 py-3 font-medium text-gray-600">Movimientos</th>
                </tr>
              </thead>
              <tbody className="divide-y">
                {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
                {history.map((r: any) => (
                  <tr key={r.id} className="hover:bg-gray-50">
                    <td className="px-4 py-3">{r.user?.firstName} {r.user?.lastName}</td>
                    <td className="px-4 py-3 text-xs text-gray-500">{new Date(r.openedAt).toLocaleString('es-MX')}</td>
                    <td className="px-4 py-3 text-right">{CURRENCY_SYMBOL}{Number(r.openingAmount).toFixed(2)}</td>
                    <td className="px-4 py-3 text-center">
                      <Badge variant={r.status === 'OPEN' ? 'success' : 'default'}>
                        {r.status === 'OPEN' ? 'Abierta' : 'Cerrada'}
                      </Badge>
                    </td>
                    <td className="px-4 py-3 text-right text-gray-500">{r._count?.movements || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>

        {/* Open Modal */}
        <Modal isOpen={showOpenModal} onClose={() => setShowOpenModal(false)} title="Abrir Caja">
          <div className="space-y-4">
            <Input label="Monto Inicial" type="number" step="0.01" min="0" value={openingAmount} onChange={(e) => setOpeningAmount(e.target.value)} placeholder="0.00" autoFocus />
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setShowOpenModal(false)} fullWidth>Cancelar</Button>
              <Button variant="success" onClick={handleOpen} loading={processing} fullWidth>Abrir Caja</Button>
            </div>
          </div>
        </Modal>

        {/* Close Modal */}
        <Modal isOpen={showCloseModal} onClose={() => setShowCloseModal(false)} title="Cerrar Caja">
          <div className="space-y-4">
            <div className="bg-yellow-50 border border-yellow-200 rounded-lg p-3">
              <div className="flex items-center gap-2 mb-1">
                <AlertTriangle className="w-4 h-4 text-yellow-600" />
                <span className="text-sm font-medium text-yellow-800">Monto esperado en caja:</span>
              </div>
              <p className="text-2xl font-bold text-yellow-900">{CURRENCY_SYMBOL}{expectedTotal.toFixed(2)}</p>
            </div>
            <Input label="Monto Real en Caja" type="number" step="0.01" min="0" value={closingAmount} onChange={(e) => setClosingAmount(e.target.value)} placeholder="0.00" autoFocus />
            {closingAmount && (
              <div className={`p-3 rounded-lg ${parseFloat(closingAmount) === expectedTotal ? 'bg-green-50 text-green-700' : 'bg-red-50 text-red-700'}`}>
                <p className="text-sm font-medium">
                  Diferencia: {CURRENCY_SYMBOL}{(parseFloat(closingAmount) - expectedTotal).toFixed(2)}
                </p>
              </div>
            )}
            <Input label="Notas" value={closingNotes} onChange={(e) => setClosingNotes(e.target.value)} placeholder="Notas opcionales del cierre" />
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setShowCloseModal(false)} fullWidth>Cancelar</Button>
              <Button variant="danger" onClick={handleClose} loading={processing} fullWidth>Cerrar Caja</Button>
            </div>
          </div>
        </Modal>

        {/* Movement Modal */}
        <Modal isOpen={showMovementModal} onClose={() => setShowMovementModal(false)} title="Registrar Movimiento">
          <div className="space-y-4">
            <Select
              label="Tipo"
              value={movementType}
              onChange={(e) => setMovementType(e.target.value)}
              options={[
                { value: 'DEPOSIT', label: 'Depósito' },
                { value: 'WITHDRAWAL', label: 'Retiro' },
                { value: 'EXPENSE', label: 'Gasto' },
                { value: 'ADJUSTMENT', label: 'Ajuste' },
              ]}
            />
            <Input label="Monto" type="number" step="0.01" min="0.01" value={movementAmount} onChange={(e) => setMovementAmount(e.target.value)} placeholder="0.00" />
            <Input label="Descripción" value={movementDescription} onChange={(e) => setMovementDescription(e.target.value)} placeholder="Descripción del movimiento" />
            <div className="flex gap-3">
              <Button variant="secondary" onClick={() => setShowMovementModal(false)} fullWidth>Cancelar</Button>
              <Button onClick={handleMovement} loading={processing} fullWidth>Registrar</Button>
            </div>
          </div>
        </Modal>
      </div>
    </AppLayout>
  );
}
