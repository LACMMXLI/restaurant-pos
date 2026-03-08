'use client';

import { useState, useEffect, useCallback } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Select from '@/components/ui/Select';
import Modal from '@/components/ui/Modal';
import Card from '@/components/ui/Card';
import Badge from '@/components/ui/Badge';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { Plus, Pencil, Trash2, Users } from 'lucide-react';
import toast from 'react-hot-toast';

interface User {
  id: number;
  username: string;
  email: string;
  firstName: string;
  lastName: string;
  roleId: number;
  role: { id: number; name: string };
  branch: { id: number; name: string } | null;
  isActive: boolean;
  lastLogin: string | null;
  createdAt: string;
}

const ROLES = [
  { value: 1, label: 'Administrador' },
  { value: 2, label: 'Cajero' },
  { value: 3, label: 'Supervisor' },
];

export default function UsersPage() {
  const [users, setUsers] = useState<User[]>([]);
  const [loading, setLoading] = useState(true);
  const [showModal, setShowModal] = useState(false);
  const [editingUser, setEditingUser] = useState<User | null>(null);
  const [saving, setSaving] = useState(false);

  const [form, setForm] = useState({
    username: '', email: '', password: '', firstName: '', lastName: '', roleId: '1', isActive: true,
  });

  const fetchData = useCallback(async () => {
    try {
      const res = await fetch('/api/users');
      if (res.ok) { const data = await res.json(); setUsers(data.data); }
    } catch { toast.error('Error al cargar usuarios'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const openCreate = () => {
    setEditingUser(null);
    setForm({ username: '', email: '', password: '', firstName: '', lastName: '', roleId: '1', isActive: true });
    setShowModal(true);
  };

  const openEdit = (user: User) => {
    setEditingUser(user);
    setForm({
      username: user.username, email: user.email, password: '', firstName: user.firstName,
      lastName: user.lastName, roleId: user.roleId.toString(), isActive: user.isActive,
    });
    setShowModal(true);
  };

  const handleSave = async () => {
    if (!form.username || !form.email || !form.firstName || !form.lastName) {
      toast.error('Completa los campos requeridos'); return;
    }
    if (!editingUser && !form.password) { toast.error('La contraseña es requerida'); return; }

    setSaving(true);
    try {
      const body: Record<string, unknown> = {
        username: form.username, email: form.email, firstName: form.firstName,
        lastName: form.lastName, roleId: parseInt(form.roleId, 10), isActive: form.isActive,
      };
      if (form.password) body.password = form.password;

      const url = editingUser ? `/api/users/${editingUser.id}` : '/api/users';
      const method = editingUser ? 'PUT' : 'POST';
      const res = await fetch(url, { method, headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body) });

      if (res.ok) {
        toast.success(editingUser ? 'Usuario actualizado' : 'Usuario creado');
        setShowModal(false); fetchData();
      } else { const err = await res.json(); toast.error(err.error || 'Error al guardar'); }
    } catch { toast.error('Error de conexión'); }
    finally { setSaving(false); }
  };

  const handleDelete = async (id: number) => {
    if (!confirm('¿Desactivar este usuario?')) return;
    try {
      const res = await fetch(`/api/users/${id}`, { method: 'DELETE' });
      if (res.ok) { toast.success('Usuario desactivado'); fetchData(); }
    } catch { toast.error('Error al eliminar'); }
  };

  return (
    <AppLayout>
      <div className="p-6">
        <div className="flex items-center justify-between mb-6">
          <div>
            <h1 className="text-2xl font-bold text-gray-900">Usuarios</h1>
            <p className="text-gray-500 text-sm mt-1">{users.length} usuarios registrados</p>
          </div>
          <Button onClick={openCreate}><Plus className="w-4 h-4 mr-2" />Nuevo Usuario</Button>
        </div>

        <Card>
          {loading ? <LoadingSpinner /> : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b bg-gray-50">
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Usuario</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Nombre</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Email</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Rol</th>
                    <th className="text-center px-4 py-3 font-medium text-gray-600">Estado</th>
                    <th className="text-left px-4 py-3 font-medium text-gray-600">Último acceso</th>
                    <th className="text-right px-4 py-3 font-medium text-gray-600">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y">
                  {users.map((user) => (
                    <tr key={user.id} className="hover:bg-gray-50">
                      <td className="px-4 py-3 font-medium text-gray-900">{user.username}</td>
                      <td className="px-4 py-3 text-gray-600">{user.firstName} {user.lastName}</td>
                      <td className="px-4 py-3 text-gray-600">{user.email}</td>
                      <td className="px-4 py-3">
                        <Badge variant="info">{user.role.name}</Badge>
                      </td>
                      <td className="px-4 py-3 text-center">
                        <Badge variant={user.isActive ? 'success' : 'danger'}>
                          {user.isActive ? 'Activo' : 'Inactivo'}
                        </Badge>
                      </td>
                      <td className="px-4 py-3 text-gray-500 text-xs">
                        {user.lastLogin ? new Date(user.lastLogin).toLocaleString('es-MX') : 'Nunca'}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1">
                          <button onClick={() => openEdit(user)} className="p-2 hover:bg-gray-100 rounded-lg">
                            <Pencil className="w-4 h-4 text-gray-500" />
                          </button>
                          <button onClick={() => handleDelete(user.id)} className="p-2 hover:bg-red-50 rounded-lg">
                            <Trash2 className="w-4 h-4 text-danger-500" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {users.length === 0 && (
                <div className="text-center py-12 text-gray-400">
                  <Users className="w-12 h-12 mx-auto mb-2 opacity-50" />
                  <p>No hay usuarios</p>
                </div>
              )}
            </div>
          )}
        </Card>

        <Modal isOpen={showModal} onClose={() => setShowModal(false)} title={editingUser ? 'Editar Usuario' : 'Nuevo Usuario'} size="lg">
          <div className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <Input label="Nombre *" value={form.firstName} onChange={(e) => setForm({ ...form, firstName: e.target.value })} />
              <Input label="Apellido *" value={form.lastName} onChange={(e) => setForm({ ...form, lastName: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input label="Usuario *" value={form.username} onChange={(e) => setForm({ ...form, username: e.target.value })} />
              <Input label="Email *" type="email" value={form.email} onChange={(e) => setForm({ ...form, email: e.target.value })} />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <Input label={editingUser ? 'Nueva Contraseña' : 'Contraseña *'} type="password" value={form.password} onChange={(e) => setForm({ ...form, password: e.target.value })} placeholder={editingUser ? 'Dejar vacío para no cambiar' : ''} />
              <Select label="Rol *" value={form.roleId} onChange={(e) => setForm({ ...form, roleId: e.target.value })} options={ROLES} />
            </div>
            <label className="flex items-center gap-2">
              <input type="checkbox" checked={form.isActive} onChange={(e) => setForm({ ...form, isActive: e.target.checked })} className="rounded" />
              <span className="text-sm">Activo</span>
            </label>
            <div className="flex gap-3 pt-2">
              <Button variant="secondary" onClick={() => setShowModal(false)} fullWidth>Cancelar</Button>
              <Button onClick={handleSave} loading={saving} fullWidth>{editingUser ? 'Actualizar' : 'Crear'}</Button>
            </div>
          </div>
        </Modal>
      </div>
    </AppLayout>
  );
}
