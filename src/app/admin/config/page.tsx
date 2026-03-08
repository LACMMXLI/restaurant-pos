'use client';

import { useState, useEffect, useCallback } from 'react';
import AppLayout from '@/components/layout/AppLayout';
import Button from '@/components/ui/Button';
import Input from '@/components/ui/Input';
import Card from '@/components/ui/Card';
import LoadingSpinner from '@/components/ui/LoadingSpinner';
import { Settings, Save, Plus, Key, Webhook } from 'lucide-react';
import toast from 'react-hot-toast';

interface ConfigItem {
  id: number;
  key: string;
  value: string;
  type: string;
}

interface ApiKeyItem {
  id: number;
  name: string;
  key: string;
  isActive: boolean;
  lastUsedAt: string | null;
  createdAt: string;
}

interface WebhookEndpointItem {
  id: number;
  url: string;
  events: string[];
  isActive: boolean;
  _count: { logs: number };
}

export default function ConfigPage() {
  const [configs, setConfigs] = useState<ConfigItem[]>([]);
  const [apiKeys, setApiKeys] = useState<ApiKeyItem[]>([]);
  const [webhookEndpoints, setWebhookEndpoints] = useState<WebhookEndpointItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  // New config form
  const [newKey, setNewKey] = useState('');
  const [newValue, setNewValue] = useState('');

  // New API key form
  const [newApiKeyName, setNewApiKeyName] = useState('');
  const [createdApiKey, setCreatedApiKey] = useState<{ key: string; secret: string } | null>(null);

  // New webhook form
  const [newWebhookUrl, setNewWebhookUrl] = useState('');
  const [newWebhookSecret, setNewWebhookSecret] = useState('');
  const [newWebhookEvents, setNewWebhookEvents] = useState('order.created,order.paid,order.cancelled');

  const fetchData = useCallback(async () => {
    try {
      const [confRes, keysRes, whRes] = await Promise.all([
        fetch('/api/config'),
        fetch('/api/api-keys'),
        fetch('/api/webhooks/endpoints'),
      ]);
      if (confRes.ok) { const d = await confRes.json(); setConfigs(d.data); }
      if (keysRes.ok) { const d = await keysRes.json(); setApiKeys(d.data); }
      if (whRes.ok) { const d = await whRes.json(); setWebhookEndpoints(d.data); }
    } catch { toast.error('Error al cargar configuración'); }
    finally { setLoading(false); }
  }, []);

  useEffect(() => { fetchData(); }, [fetchData]);

  const saveConfig = async () => {
    if (!newKey || !newValue) { toast.error('Clave y valor requeridos'); return; }
    setSaving(true);
    try {
      const res = await fetch('/api/config', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ key: newKey, value: newValue }),
      });
      if (res.ok) {
        toast.success('Configuración guardada');
        setNewKey(''); setNewValue('');
        fetchData();
      }
    } catch { toast.error('Error'); }
    finally { setSaving(false); }
  };

  const createApiKey = async () => {
    if (!newApiKeyName) { toast.error('Nombre requerido'); return; }
    try {
      const res = await fetch('/api/api-keys', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name: newApiKeyName }),
      });
      if (res.ok) {
        const data = await res.json();
        setCreatedApiKey({ key: data.data.key, secret: data.data.secret });
        setNewApiKeyName('');
        toast.success('API Key creada');
        fetchData();
      }
    } catch { toast.error('Error al crear API Key'); }
  };

  const createWebhookEndpoint = async () => {
    if (!newWebhookUrl || !newWebhookSecret) { toast.error('URL y secreto requeridos'); return; }
    try {
      const res = await fetch('/api/webhooks/endpoints', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          url: newWebhookUrl,
          secret: newWebhookSecret,
          events: newWebhookEvents.split(',').map((e) => e.trim()),
        }),
      });
      if (res.ok) {
        toast.success('Endpoint de webhook creado');
        setNewWebhookUrl(''); setNewWebhookSecret(''); setNewWebhookEvents('order.created,order.paid,order.cancelled');
        fetchData();
      } else { const err = await res.json(); toast.error(err.error || 'Error'); }
    } catch { toast.error('Error'); }
  };

  if (loading) return <AppLayout><div className="p-6"><LoadingSpinner /></div></AppLayout>;

  return (
    <AppLayout>
      <div className="p-6 space-y-6">
        <h1 className="text-2xl font-bold text-gray-900 flex items-center gap-2">
          <Settings className="w-6 h-6" />
          Configuración del Sistema
        </h1>

        {/* Business Config */}
        <Card>
          <h3 className="text-lg font-semibold text-gray-900 mb-4">Configuración del Negocio</h3>
          <div className="space-y-3 mb-4">
            {configs.map((c) => (
              <div key={c.id} className="flex items-center gap-4 p-2 bg-gray-50 rounded-lg">
                <span className="text-sm font-mono text-gray-600 w-48">{c.key}</span>
                <span className="text-sm text-gray-900 flex-1">{c.value}</span>
              </div>
            ))}
            {configs.length === 0 && <p className="text-sm text-gray-400">Sin configuraciones</p>}
          </div>
          <div className="flex gap-3 items-end">
            <Input label="Clave" value={newKey} onChange={(e) => setNewKey(e.target.value)} placeholder="business_name" />
            <Input label="Valor" value={newValue} onChange={(e) => setNewValue(e.target.value)} placeholder="Mi Restaurante" />
            <Button onClick={saveConfig} loading={saving}><Save className="w-4 h-4 mr-1" />Guardar</Button>
          </div>
        </Card>

        {/* API Keys */}
        <Card>
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Key className="w-5 h-5" />
            API Keys
          </h3>
          <div className="space-y-2 mb-4">
            {apiKeys.map((k) => (
              <div key={k.id} className="flex items-center gap-4 p-3 bg-gray-50 rounded-lg">
                <div className="flex-1">
                  <p className="text-sm font-medium">{k.name}</p>
                  <p className="text-xs font-mono text-gray-400">{k.key.substring(0, 16)}...</p>
                </div>
                <span className={`text-xs px-2 py-1 rounded-full ${k.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                  {k.isActive ? 'Activa' : 'Inactiva'}
                </span>
              </div>
            ))}
          </div>
          {createdApiKey && (
            <div className="mb-4 p-4 bg-yellow-50 border border-yellow-200 rounded-lg">
              <p className="text-sm font-semibold text-yellow-800 mb-2">Guarda estas credenciales (no se mostrarán de nuevo):</p>
              <p className="text-xs font-mono">Key: {createdApiKey.key}</p>
              <p className="text-xs font-mono">Secret: {createdApiKey.secret}</p>
            </div>
          )}
          <div className="flex gap-3 items-end">
            <Input label="Nombre" value={newApiKeyName} onChange={(e) => setNewApiKeyName(e.target.value)} placeholder="Mi integración" />
            <Button onClick={createApiKey}><Plus className="w-4 h-4 mr-1" />Crear API Key</Button>
          </div>
        </Card>

        {/* Webhook Endpoints */}
        <Card>
          <h3 className="text-lg font-semibold text-gray-900 mb-4 flex items-center gap-2">
            <Webhook className="w-5 h-5" />
            Webhook Endpoints
          </h3>
          <div className="space-y-2 mb-4">
            {webhookEndpoints.map((ep) => (
              <div key={ep.id} className="p-3 bg-gray-50 rounded-lg">
                <div className="flex items-center justify-between mb-1">
                  <p className="text-sm font-mono text-gray-900">{ep.url}</p>
                  <span className={`text-xs px-2 py-1 rounded-full ${ep.isActive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {ep.isActive ? 'Activo' : 'Inactivo'}
                  </span>
                </div>
                <p className="text-xs text-gray-500">Eventos: {(ep.events as string[]).join(', ')} | Logs: {ep._count.logs}</p>
              </div>
            ))}
            {webhookEndpoints.length === 0 && <p className="text-sm text-gray-400">Sin endpoints configurados</p>}
          </div>
          <div className="space-y-3">
            <Input label="URL" value={newWebhookUrl} onChange={(e) => setNewWebhookUrl(e.target.value)} placeholder="https://example.com/webhook" />
            <Input label="Secreto (min 16 caracteres)" value={newWebhookSecret} onChange={(e) => setNewWebhookSecret(e.target.value)} placeholder="my-webhook-secret-key" />
            <Input label="Eventos (separados por coma)" value={newWebhookEvents} onChange={(e) => setNewWebhookEvents(e.target.value)} />
            <Button onClick={createWebhookEndpoint}><Plus className="w-4 h-4 mr-1" />Registrar Webhook</Button>
          </div>
        </Card>
      </div>
    </AppLayout>
  );
}
