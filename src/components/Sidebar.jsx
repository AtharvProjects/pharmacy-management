import React from 'react';
import { LayoutDashboard, Receipt, Package, ShoppingCart, Users, Stethoscope, TruckIcon, BarChart3, Settings } from 'lucide-react';

const navItems = [
  { id: 'dashboard', label: 'Dashboard', icon: LayoutDashboard },
  { id: 'billing', label: 'Billing', icon: Receipt },
  { id: 'inventory', label: 'Inventory', icon: Package },
  { id: 'purchases', label: 'Purchases', icon: ShoppingCart },
  { id: 'customers', label: 'Customers', icon: Users },
  { id: 'doctors', label: 'Doctors', icon: Stethoscope },
  { id: 'suppliers', label: 'Suppliers', icon: TruckIcon },
  { id: 'reports', label: 'Reports', icon: BarChart3 },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ activePage, onNavigate }) {
  return (
    <aside className="sidebar">
      <div className="sidebar-brand">
        <h1>Shree Samarth<br/>Medical</h1>
        <div className="subtitle">Pharmacy Management</div>
      </div>
      <nav className="sidebar-nav">
        {navItems.map(item => (
          <button
            key={item.id}
            className={`nav-item ${activePage === item.id ? 'active' : ''}`}
            onClick={() => onNavigate(item.id)}
          >
            <item.icon />
            {item.label}
          </button>
        ))}
      </nav>
    </aside>
  );
}
