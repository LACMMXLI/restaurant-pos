'use client';

import React from 'react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import {
  LayoutDashboard,
  ShoppingCart,
  Package,
  FolderOpen,
  Users,
  BarChart3,
  Settings,
  Wallet,
  LogOut,
  Webhook,
  Key,
} from 'lucide-react';

interface SidebarProps {
  userRole: string;
  userName: string;
  onLogout: () => void;
}

const menuItems = [
  { href: '/pos', label: 'POS / Caja', icon: ShoppingCart, roles: ['admin', 'cashier', 'supervisor'] },
  { href: '/admin/products', label: 'Productos', icon: Package, roles: ['admin', 'supervisor'] },
  { href: '/admin/categories', label: 'Categorías', icon: FolderOpen, roles: ['admin', 'supervisor'] },
  { href: '/admin/users', label: 'Usuarios', icon: Users, roles: ['admin'] },
  { href: '/admin/sales', label: 'Ventas', icon: BarChart3, roles: ['admin', 'supervisor'] },
  { href: '/cash-register', label: 'Corte de Caja', icon: Wallet, roles: ['admin', 'cashier', 'supervisor'] },
  { href: '/admin/config', label: 'Configuración', icon: Settings, roles: ['admin'] },
];

export default function Sidebar({ userRole, userName, onLogout }: SidebarProps) {
  const pathname = usePathname();

  const filteredItems = menuItems.filter((item) => item.roles.includes(userRole));

  return (
    <aside className="fixed left-0 top-0 h-full w-64 bg-gray-900 text-white flex flex-col z-40">
      <div className="p-4 border-b border-gray-700">
        <h1 className="text-xl font-bold text-primary-400">Restaurant POS</h1>
        <p className="text-sm text-gray-400 mt-1">{userName}</p>
        <span className="inline-block mt-1 px-2 py-0.5 bg-primary-600/20 text-primary-300 text-xs rounded-full capitalize">
          {userRole}
        </span>
      </div>

      <nav className="flex-1 py-4 overflow-y-auto">
        {filteredItems.map((item) => {
          const Icon = item.icon;
          const isActive = pathname === item.href || pathname.startsWith(item.href + '/');
          return (
            <Link
              key={item.href}
              href={item.href}
              className={`flex items-center gap-3 px-4 py-3 mx-2 rounded-lg transition-colors ${
                isActive
                  ? 'bg-primary-600 text-white'
                  : 'text-gray-300 hover:bg-gray-800 hover:text-white'
              }`}
            >
              <Icon className="w-5 h-5 flex-shrink-0" />
              <span className="text-sm font-medium">{item.label}</span>
            </Link>
          );
        })}
      </nav>

      <div className="p-4 border-t border-gray-700">
        <button
          onClick={onLogout}
          className="flex items-center gap-3 w-full px-4 py-2.5 text-gray-300 hover:bg-gray-800 hover:text-white rounded-lg transition-colors"
        >
          <LogOut className="w-5 h-5" />
          <span className="text-sm font-medium">Cerrar Sesión</span>
        </button>
      </div>
    </aside>
  );
}
