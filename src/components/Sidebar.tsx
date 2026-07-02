/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { NavLink, useLocation } from 'react-router-dom';
import * as Lucide from 'lucide-react';
import { usePlatform } from '../store';
import { MenuItem } from '../types';
import { usePermission } from '../permissions';

const NAVIGATION_MENU: MenuItem[] = [
  { path: '/dashboard', title: 'Dashboard', icon: 'LayoutDashboard', requiredPermission: '' },
  { path: '/setup', title: 'School Setup', icon: 'Settings', requiredPermission: 'manage_school' },
  { path: '/people', title: 'People', icon: 'Users', requiredPermission: 'view_users' },
  { path: '/academics', title: 'Academics', icon: 'GraduationCap', requiredPermission: 'view_academics' },
  { path: '/finance', title: 'Finance', icon: 'CreditCard', requiredPermission: 'view_finance' },
  { path: '/external', title: 'External Hub', icon: 'Globe', requiredPermission: '' },
  { path: '/website', title: 'Website Builder', icon: 'MonitorSmartphone', requiredPermission: '' },
  { path: '/reports', title: 'Reports', icon: 'BarChart3', requiredPermission: '' }
];

/**
 * Dynamic icon rendering engine.
 * Maps Lucide names stored dynamically inside our mock catalog.
 */
function DynamicIcon({ name, className = 'w-4 h-4' }: { name?: string; className?: string }) {
  if (!name) return null;
  const IconComponent = (Lucide as any)[name] || Lucide.HelpCircle;
  return <IconComponent className={className} id={`icon_${name}`} />;
}

interface SidebarProps {
  mobileOpen: boolean;
  setMobileOpen: (open: boolean) => void;
}

export default function Sidebar({ mobileOpen, setMobileOpen }: SidebarProps) {
  const { currentUser, activeTenant, setCurrentUser } = usePlatform();
  const location = useLocation();

  const queryParams = new URLSearchParams(location.search);
  const activeTabParam = queryParams.get('tab') || 'dashboard';

  const superAdminTabs = [
    { id: 'dashboard', title: 'Dashboard & Timeline', icon: 'Activity' },
    { id: 'schools', title: 'School Status Monitor', icon: 'School' },
    { id: 'billing', title: 'Billing & Instructions', icon: 'Calculator' },
    { id: 'invoices', title: 'Invoice Lifecycle Tracker', icon: 'Receipt' },
    { id: 'subscriptions', title: 'Enforcement Policies', icon: 'ShieldCheck' },
    { id: 'controls', title: 'Audit Controls', icon: 'Terminal' },
    { id: 'production', title: 'Deploy & Hardening', icon: 'ServerCrash' },
  ];

  // Tracks open/collapsed states for nested menu trees
  const [expandedSubmenus, setExpandedSubmenus] = useState<Record<string, boolean>>(() => {
    const initial: Record<string, boolean> = {};
    // Pre-expand submenus if active child is matched on initialization
    NAVIGATION_MENU.forEach((item) => {
      if (item.children) {
        const hasActiveChild = item.children.some((child) => location.pathname.startsWith(child.path));
        if (hasActiveChild) {
          initial[item.title] = true;
        }
      }
    });
    return initial;
  });

  const toggleSubmenu = (title: string, e: React.MouseEvent) => {
    e.preventDefault();
    setExpandedSubmenus((prev) => ({
      ...prev,
      [title]: !prev[title],
    }));
  };

  /**
   * Helper function to render a unified or dynamic submenu navigation item.
   * Leverages custom typography, margins and opacity guidelines to capture the theme.
   */
  const renderMenuItem = (item: MenuItem) => {
    const isExpanded = !!expandedSubmenus[item.title];
    const hasChildren = item.children && item.children.length > 0;
    const isItemActive = location.pathname.startsWith(item.path);

    if (hasChildren) {
      return (
        <div key={item.title} className="space-y-1" id={`sidebar_menu_${item.title.toLowerCase().replace(/\s+/g, '_')}`}>
          <button
            onClick={(e) => toggleSubmenu(item.title, e)}
            className={`w-full flex items-center justify-between px-3 py-2 text-xs rounded-md transition-all font-medium ${
              isItemActive
                ? 'bg-indigo-600/10 text-indigo-400'
                : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-3">
              <DynamicIcon name={item.icon} className="w-5 h-5 opacity-70" />
              <span>{item.title}</span>
            </div>
            <Lucide.ChevronDown
              className={`w-3.5 h-3.5 transition-transform text-slate-500 ${isExpanded ? 'rotate-180 text-white' : ''}`}
            />
          </button>

          {/* Nested Children Tree */}
          {isExpanded && (
            <div className="pl-11 pr-3 py-1 space-y-1 text-[11px]">
              {item.children?.map((child) => {
                const isChildActive = location.pathname === child.path;
                return (
                  <NavLink
                    key={child.title}
                    to={child.path}
                    onClick={() => setMobileOpen(false)}
                    className={`block py-1.5 rounded transition-all ${
                      isChildActive
                        ? 'text-indigo-400 font-semibold'
                        : 'text-slate-400 hover:text-indigo-300'
                    }`}
                  >
                    {child.title}
                  </NavLink>
                );
              })}
            </div>
          )}
        </div>
      );
    }

    return (
      <NavLink
        key={item.title}
        to={item.path}
        onClick={() => setMobileOpen(false)}
        className={({ isActive }) =>
          `flex items-center gap-3 px-3 py-2 text-xs rounded-md transition-all font-medium ${
            isActive
              ? 'bg-indigo-600 text-white font-semibold'
              : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
          }`
        }
      >
        <DynamicIcon name={item.icon} className="w-5 h-5 opacity-70" />
        <span>{item.title}</span>
      </NavLink>
    );
  };

  // Pre-evaluate permissions in-line to cleanly adhere to the React Rules of Hooks
  const menuPermissions: Record<string, boolean> = {
    Dashboard: usePermission(NAVIGATION_MENU[0].requiredPermission || ''),
    'School Setup': usePermission(NAVIGATION_MENU[1].requiredPermission || ''),
    People: usePermission(NAVIGATION_MENU[2].requiredPermission || ''),
    Academics: usePermission(NAVIGATION_MENU[3].requiredPermission || ''),
    Finance: usePermission(NAVIGATION_MENU[4].requiredPermission || ''),
    'External Hub': usePermission(NAVIGATION_MENU[5].requiredPermission || ''),
    'Website Builder': usePermission(NAVIGATION_MENU[6].requiredPermission || ''),
    Reports: usePermission(NAVIGATION_MENU[7].requiredPermission || ''),
    'SaaS Config': true, // Make it pass allowed check, but we protect it via route/ui
  };

  /**
   * Evaluates if active menu item is structurally accessible by currently logged session user.
   */
  const allowedItems = NAVIGATION_MENU.filter((item) => {
    return menuPermissions[item.title] ?? false;
  });

  const baseSidebarContent = (
    <div className="flex flex-col h-full bg-slate-900 text-slate-300 border-r border-slate-800" id="sidebar_container">
      {/* Brand logo details block with elegant Professional Polish design */}
      <div className="h-16 flex items-center px-6 bg-slate-950 border-b border-slate-800/55 shrink-0">
        <img
          src="/src/assets/images/melora_black_sheep_logo_1780267573212.png"
          alt="Melora Logo"
          className="w-8 h-8 rounded object-cover mr-3 select-none"
          referrerPolicy="no-referrer"
        />
        <div>
          <h1 className="text-white font-semibold text-sm tracking-tight leading-none">
            Melora <span className="text-indigo-400 text-[10px] font-semibold align-top ml-1">PRO</span>
          </h1>
          <p className="text-[9px] text-[#64748b] font-mono mt-1">
            v1.0.0 Main Node
          </p>
        </div>
      </div>

      {/* Dynamic modules lists */}
      <nav className="flex-1 overflow-y-auto py-5 px-3 space-y-4">
        {(currentUser?.permissions?.includes('saas.admin') || currentUser?.permissions?.includes('*')) ? (
          <div>
            <div className="text-indigo-400 text-[9px] font-bold uppercase tracking-wider px-3 mb-2 font-mono">
              Control Plane Nodes
            </div>
            <div className="space-y-1">
              {superAdminTabs.map((tab) => {
                const isActive = (location.pathname === '/saas-dashboard' || location.pathname === '/saas-billing') && activeTabParam === tab.id;
                return (
                  <NavLink
                    key={tab.id}
                    to={`/saas-dashboard?tab=${tab.id}`}
                    onClick={() => setMobileOpen(false)}
                    className={`flex items-center gap-3 px-3 py-2 text-xs rounded-md transition-all font-medium ${
                      isActive
                        ? 'bg-indigo-600 text-white font-semibold shadow-md shadow-indigo-600/10'
                        : 'text-slate-300 hover:bg-slate-800/60 hover:text-white'
                    }`}
                  >
                    <DynamicIcon name={tab.icon} className="w-5 h-5 opacity-70" />
                    <span>{tab.title}</span>
                  </NavLink>
                );
              })}
            </div>
          </div>
        ) : (
          <>
            {/* Core Workspace Section */}
            <div>
              <div className="text-slate-500 text-[9px] font-bold uppercase tracking-wider px-3 mb-2 font-mono">
                Core Portal
              </div>
              <div className="space-y-1">
                {allowedItems
                  .filter((item) => ['Dashboard', 'School Setup'].includes(item.title))
                  .map((item) => renderMenuItem(item))}
              </div>
            </div>

            {/* Directory & Teaching Section */}
            <div>
              <div className="text-slate-500 text-[9px] font-bold uppercase tracking-wider px-3 mb-2 font-mono">
                Academic Verticals
              </div>
              <div className="space-y-1">
                {allowedItems
                  .filter((item) => ['People', 'Academics'].includes(item.title))
                  .map((item) => renderMenuItem(item))}
              </div>
            </div>

            {/* Administration Section */}
            <div>
              <div className="text-slate-500 text-[9px] font-bold uppercase tracking-wider px-3 mb-2 font-mono">
                Logistics & Business
              </div>
              <div className="space-y-1">
                {allowedItems
                  .filter((item) => ['Finance', 'External Hub', 'Website Builder', 'Reports'].includes(item.title))
                  .map((item) => renderMenuItem(item))}
              </div>
            </div>
          </>
        )}
      </nav>

      {/* Bottom active profile scope indicator details */}
      <div className="p-4 border-t border-slate-800 bg-slate-950/40 space-y-3">
        {(currentUser?.permissions?.includes('saas.admin') || currentUser?.permissions?.includes('*')) ? (
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center justify-center text-[11px] font-bold select-none shrink-0 font-mono">
              ★
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-[11px] font-bold text-slate-300 truncate tracking-tight leading-tight">SaaS Cloud Controller</h4>
              <p className="text-[9px] text-[#22c55e] font-bold font-mono mt-0.5 leading-none tracking-wider">
                ROOT SUPERUSER
              </p>
            </div>
          </div>
        ) : (
          <div className="flex items-center gap-2.5">
            <div className="w-6 h-6 rounded bg-slate-800 flex items-center justify-center text-[10px] font-mono text-indigo-400 font-bold uppercase shrink-0">
              {activeTenant?.tier?.charAt(0) || 'B'}
            </div>
            <div className="min-w-0 flex-1">
              <h4 className="text-[11px] font-bold text-slate-400 truncate tracking-tight leading-tight">{activeTenant?.name}</h4>
              <p className="text-[9px] text-slate-500 font-mono mt-0.5 leading-none">
                Code: <strong className="text-slate-450 font-bold">{activeTenant?.code}</strong>
              </p>
            </div>
          </div>
        )}

        {/* Global Sign Out Button accessible to all roles and users */}
        <button
          onClick={() => {
            setCurrentUser(null);
            setMobileOpen(false);
          }}
          className="w-full flex items-center justify-center gap-1.5 px-3 py-1.5 text-[10px] font-bold text-rose-400 bg-rose-500/10 border border-rose-500/15 rounded-md hover:bg-rose-500 hover:text-white transition-all font-mono tracking-wider cursor-pointer"
          id="sidebar_sign_out_btn"
        >
          <Lucide.LogOut className="w-3.5 h-3.5" />
          <span>SIGN OUT NODE</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Persistent Sidebar drawer (Visible on md+) */}
      <aside className="hidden md:block w-64 h-screen sticky top-0 shrink-0">
        {baseSidebarContent}
      </aside>

      {/* Mobile Drawer Drawer overlay */}
      {mobileOpen && (
        <div
          className="fixed inset-0 z-40 bg-slate-900/60 md:hidden animate-fade-in"
          onClick={() => setMobileOpen(false)}
          id="mobile_sidebar_backdrop"
        >
          <div
            className="w-64 h-full bg-slate-900"
            onClick={(e) => e.stopPropagation()}
            id="mobile_sidebar_content"
          >
            {baseSidebarContent}
          </div>
        </div>
      )}
    </>
  );
}
