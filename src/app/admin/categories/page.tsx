'use client';

import { useState, useEffect, useCallback } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Modal from '@/components/ui/Modal';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { Plus, Pencil, Trash2, FolderOpen } from 'lucide-react';
import toast from 'react-hot-toast';

interface Category {
  id: number;
  name: string;
  description: string | null;
  color: string | null;
  icon: string | null;
  sortOrder: number;
  isActive: boolean;
  _count: { products: number };
}

export default function CategoriesPage() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    name: '',
    description: '',
    color: '#3b82f6',
    sortOrder: '0',
    isActive: true,
  });

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/categories?active=false');
      if (res.ok) {
        const data = await res.json();
        setCategories(data.data);
      }
    } catch {
      toast.error('Error al cargar categorías');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => {
    setEditingCategory(null);
    setForm({ name: '', description: '', color: '#3b82f6', sortOrder: '0', isActive: true });
    setShowModal(true);
  };

  const openEdit = (cat: Category) => {
    setEditingCategory(cat);
    setForm({
      name: cat.name,
      description: cat.description || '',
      color: cat.color || '#3b82f6',
      sortOrder: cat.sortOrder.toString(),
      isActive: cat.isActive,
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.name) { toast.error('El nombre es requerido'); return; }
    setSaving(true);
    try {
      const body = {
        name: form.name,
        description: form.description || undefined,
        color: form.color,
        sortOrder: parseInt(form.sortOrder, 10) || 0,
        isActive: form.isActive,
      };
      const url = editingCategory ? `/api/categories/${editingCategory.id}` : '/api/categories';
      const method = editingCategory ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });
      if (res.ok) {
        toast.success(editingCategory ? 'Categoría actualizada' : 'Categoría creada');
        setShowModal(false);
        fetchData();
      } else {
        const err = await res.json();
        toast.error(err.error || 'Error al guardar');
      }
    } catch { toast.error('Error de conexión'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('¿Desactivar esta categoría?')) return;
    try {
      const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success('Categoría desactivada'); fetchData(); }
    } catch { toast.error('Error al eliminar'); }
  };

  return (
    <AppLayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Categorías</h1>
            <p className="text-gray-500 text-sm mt-1">{categories.length} categorías</p>
          </div>
          <Button onClick={openCreate}><Plus className="w-4 h-4 mr-2" />Nueva Categoría</Button>
        </div>

        <Card>
          {loading ? <LoadingSpinner /> : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {categories.map((cat) => (
                <div key={cat.id} className="border rounded-xl p-4 hover:shadow-md transition-shadow">
                  <div className="flex items-start justify-between">
                    <div className="flex items-center gap-3">
                      <div className="w-10 h-10 rounded-lg flex items-center justify-center" style={{ backgroundColor: cat.color || '#3b82f6' }}>
                        <FolderOpen className="w-5 h-5 text-white" />
                      </div>
                      <div>
                        <h3 className="font-medium text-gray-900">{cat.name}</h3>
                        <p className="text-xs text-gray-500">{cat._count.products} productos</p>
                      </div>
                    </div>
                    <Badge variant={cat.isActive ? 'success' : 'danger'}>
                      {cat.isActive ? 'Activa' : 'Inactiva'}
                    </Badge>
                  </div>
                  {cat.description && <p className="text-sm text-gray-500 mt-2">{cat.description}</p>}
                  <div className="flex gap-2 mt-3">
                    <button onClick={() => openEdit(cat)} className="text-xs text-primary-600 hover:underline flex items-center gap-1">
                      <Pencil className="w-3 h-3" />Editar
                    </button>
                    <button onClick={() => handleDelete(cat.id)} className="text-xs text-danger-600 hover:underline flex items-center gap-1">
                      <Trash2 className="w-3 h-3" />Desactivar
                    </button>
                  </div>
                </div>
              ))}
              {categories.length === 0 && (
                <div className="col-span-full text-center py-12 text-gray-400">
                  <FolderOpen className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No hay categorías</p>
                </div>
              )}
            </div>
          )}
        </Card>

        <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingCategory ? 'Editar Categoría' : 'Nueva Categoría'}>
          <div className="space-y-4">
            <Input label="Nombre *" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} placeholder="Nombre de la categoría" />
            <Input label="Descripción" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} placeholder="Descripción opcional" />
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Color</label>
                <input type="color" value={form.color} onChange={(e) => setForm({ ...form, color: e.target.value })} className="w-full h-10 rounded-lg border cursor-pointer" />
              </div>
              <Input label="Orden" type="number" value={form.sortOrder} onChange={(e) => setForm({ ...form, sortOrder: e.target.value })} />
            </div>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="rounded" />
              <span className="text-sm">Activa</span>
            </label>
            <div className="flex gap-3 pt-2">
              <Button variant="secondary" onClick={() => setShowModal(false)} fullWidth>Cancelar</Button>
              <Button onClick={handleSave} loading={saving} fullWidth>{editingCategory ? 'Actualizar' : 'Crear'}</Button>
            </div>
          </div>
        </Modal>
      </div>
    </AppLayout>
  );
}
