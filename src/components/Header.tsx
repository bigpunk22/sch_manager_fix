/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useRef, useEffect } from 'react';
import { useLocation, Link } from 'react-router-dom';
import * as Lucide from 'lucide-react';
import { usePlatform } from '../store';
import { User, Tenant } from '../types';
import { ROLE_LABELS, UserRole } from '../permissions';
import { roleService } from '../services/roleService';

interface HeaderProps {
  setMobileOpen: (open: boolean) => void;
}

export default function Header({ setMobileOpen }: HeaderProps) {
  const location = useLocation();
  const {
    activeTenant,
    setActiveTenant,
    currentUser,
    setCurrentUser,
    notifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    tenants,
  } = usePlatform();

  const [tick, setTick] = useState(0);

  useEffect(() => {
    const handleUpdate = () => setTick((t) => t + 1);
    window.addEventListener('sms_permissions_updated', handleUpdate);
    return () => window.removeEventListener('sms_permissions_updated', handleUpdate);
  }, []);

  const tenantId = activeTenant?.id || currentUser?.tenantId || '';
  const customRoles = roleService.getRolesForTenant(tenantId);
  const matchedRole = customRoles.find((r) => r.id === currentUser?.role);
  const activeRoleLabel = currentUser?.permissions?.includes('*') 
    ? 'Super Admin' 
    : (matchedRole?.name || ROLE_LABELS[currentUser?.role as UserRole] || currentUser?.role || 'No User');

  // Dialog Dropdowns toggles
  const [notificationsOpen, setNotificationsOpen] = useState(false);
  const [profileOpen, setProfileOpen] = useState(false);
  const [tenantOpen, setTenantOpen] = useState(false);
  const [roleOpen, setRoleOpen] = useState(false);

  // Dynamic dynamic breadcrumbs generation engine based on active window paths
  const getBreadcrumbs = () => {
    const paths = location.pathname.split('/').filter(Boolean);
    const breadcrumbs = [{ label: 'App Portal', path: '/dashboard' }];

    let currentPath = '';
    paths.forEach((p) => {
      currentPath += `/${p}`;
      const capitalizedLabel = p
        .replace(/-/g, ' ')
        .split(' ')
        .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
        .join(' ');

      breadcrumbs.push({
        label: capitalizedLabel,
        path: currentPath,
      });
    });

    // Remove duplicates if the first segment is already Dashboard
    if (paths[0] === 'dashboard') {
      breadcrumbs.shift();
    }

    return breadcrumbs;
  };

  const breadcrumbs = getBreadcrumbs();
  const unreadCount = notifications.filter((n) => !n.read).length;

  return (
    <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-8 sticky top-0 z-35 shrink-0" id="app_header">
      {/* Mobile control toggle and dynamic breadcrumbs indicator */}
      <div className="flex items-center gap-4">
        {(!currentUser?.permissions?.includes('*')) && (
          <button
            onClick={() => setMobileOpen(true)}
            className="p-1.5 px-3 bg-slate-100 border border-slate-200 rounded text-slate-600 hover:bg-slate-200 md:hidden"
            id="mobile_sidebar_toggle"
          >
            <Lucide.Menu className="w-4 h-4" />
          </button>
        )}

        {/* Dynamic Breadcrumbs system aligned with Professional Polish */}
        <nav className="hidden sm:flex" aria-label="Breadcrumb" id="breadcrumbs_nav">
          <ol className="flex items-center space-x-2 text-sm font-medium text-slate-500">
            {breadcrumbs.map((crumb, idx) => (
              <React.Fragment key={crumb.path}>
                {idx > 0 && (
                  <li>
                    <Lucide.ChevronRight className="w-4 h-4 text-slate-300" />
                  </li>
                )}
                {idx === breadcrumbs.length - 1 ? (
                  <li className="text-slate-900 font-semibold">{crumb.label}</li>
                ) : (
                  <li>
                    <Link to={crumb.path} className="hover:text-indigo-600 transition-colors">
                      {crumb.label}
                    </Link>
                  </li>
                )}
              </React.Fragment>
            ))}
          </ol>
        </nav>
      </div>

      {/* SaaS Controls, Switchers, alerts trays */}
      <div className="flex items-center space-x-6">
        
        {/* SIMULATOR: Tenant Switching Tool */}
        {(currentUser?.permissions?.includes('*')) && (
          <div className="relative">
            <button
              onClick={() => setTenantOpen(!tenantOpen)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-amber-50 text-amber-900 border border-amber-200 text-xs font-semibold hover:bg-amber-100/70 transition-colors"
              id="tenant_simulator_btn"
            >
              <Lucide.School className="w-3.5 h-3.5 text-amber-600" />
              <span className="max-w-[124px] truncate">{activeTenant?.name}</span>
              <Lucide.ChevronDown className="w-3.5 h-3.5 text-amber-600" />
            </button>
            
            {tenantOpen && (
              <div className="absolute right-0 mt-2 w-64 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-50 text-xs" id="tenant_sim_dropdown">
                <div className="px-3 py-2 bg-amber-50/50 border-b border-slate-100 font-bold text-[10px] tracking-wider uppercase text-amber-800 font-mono">
                  SaaS Multi-Tenant Nodes Selector
                </div>
                {tenants.map((t) => (
                  <button
                    key={t.id}
                    onClick={() => {
                      // Note: Super admin tenant view switching is temporary in React state
                      setTenantOpen(false);
                      // In a real app, this should either call an API to switch context or just update local React context if allowed
                    }}
                    className={`w-full flex items-center justify-between px-3 py-2 text-left hover:bg-slate-50 ${
                      activeTenant?.id === t.id ? 'bg-indigo-50/40 text-indigo-600 font-semibold' : 'text-slate-700'
                    }`}
                  >
                    <div className="min-w-0 pr-2">
                      <p className="font-semibold truncate">{t.name}</p>
                      <div className="flex gap-1.5 items-center mt-0.5">
                        <span className="text-[8px] bg-blue-50 border border-blue-200 text-blue-700 font-extrabold px-1 py-0.2 rounded font-mono shrink-0">CODE: {t.code}</span>
                        <span className="text-[9px] text-slate-400 font-mono truncate">{t.subdomain}.saas-school.edu</span>
                      </div>
                    </div>
                    <span className="bg-slate-100 py-0.5 px-1 rounded text-[9px] uppercase font-mono font-bold text-slate-500 shrink-0 select-none">
                      {t.tier}
                    </span>
                  </button>
                ))}
              </div>
            )}
          </div>
        )}

        {/* SIMULATOR: User Role Switching Tool removed due to strict isolation rules */}

        {/* Notification bell dropdown list placeholder */}
        <div className="relative">
          <button
            onClick={() => setNotificationsOpen(!notificationsOpen)}
            className="p-1 px-2 text-slate-400 hover:text-slate-600 relative cursor-pointer"
            id="notifications_menu_toggle"
          >
            <Lucide.Bell className="w-6 h-6" />
            {unreadCount > 0 && (
              <span className="absolute top-0 right-0 w-2.5 h-2.5 bg-red-500 rounded-full border-2 border-white"></span>
            )}
          </button>

          {notificationsOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-lg shadow-lg text-xs py-1 z-50" id="notifications_overlay_panel">
              <div className="px-3.5 py-2.5 border-b border-slate-200 bg-slate-50 flex justify-between items-center">
                <span className="font-bold text-slate-800 tracking-tight">Tenant Log Alerts</span>
                {unreadCount > 0 && (
                  <button
                    onClick={() => markAllNotificationsAsRead()}
                    className="text-[10px] text-indigo-600 font-semibold hover:underline"
                  >
                    Clear All
                  </button>
                )}
              </div>
              <div className="max-h-64 overflow-y-auto divide-y divide-slate-100">
                {notifications.length === 0 ? (
                  <p className="text-center p-4 text-slate-400">All cleared.</p>
                ) : (
                  notifications.map((not) => (
                    <div
                      key={not.id}
                      onClick={() => markNotificationAsRead(not.id)}
                      className={`p-3.5 transition-colors cursor-pointer hover:bg-slate-50 ${
                        !not.read ? 'bg-indigo-50/20' : ''
                      }`}
                    >
                      <div className="flex justify-between items-start gap-1">
                        <span className={`font-semibold text-slate-800 ${!not.read ? 'text-indigo-900 font-bold' : ''}`}>
                          {not.title}
                        </span>
                        {!not.read && <span className="w-2 h-2 rounded-full bg-indigo-600 mt-1"></span>}
                      </div>
                      <p className="text-slate-500 text-[11px] mt-1">{not.message}</p>
                    </div>
                  ))
                )}
              </div>
            </div>
          )}
        </div>

        {/* Structural vertical divider separating system controls and profile blocks */}
        <div className="h-8 w-px bg-slate-200"></div>

        {/* User profile details matching exactly the layout style of the theme design */}
        <div className="relative">
          <div
            onClick={() => setProfileOpen(!profileOpen)}
            className="flex items-center space-x-3 cursor-pointer"
            id="profile_menu_toggle"
          >
            <div className="text-right hidden sm:block">
              <div className="text-sm font-semibold text-slate-900 leading-none">{currentUser.name}</div>
              <div className="text-[10px] text-slate-500 font-mono mt-1">
                {activeRoleLabel}
              </div>
            </div>
            <div className="w-9 h-9 bg-slate-200 rounded-full border border-slate-300 flex items-center justify-center text-slate-600 font-bold text-xs select-none">
              {currentUser.name.split(' ').map((n) => n.charAt(0)).join('')}
            </div>
          </div>

          {profileOpen && (
            <div className="absolute right-0 mt-2 w-56 bg-white border border-slate-200 rounded-lg shadow-lg py-1 z-50 text-xs" id="profile_overlay_panel">
              <div className="px-3.5 py-2.5 border-b border-slate-200">
                <p className="font-bold text-slate-800">{currentUser.name}</p>
                <p className="text-[10px] text-slate-400 font-mono truncate">{currentUser.email}</p>
              </div>
              <button disabled className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-slate-600 cursor-not-allowed text-[11px] font-mono">
                User Access Keys
              </button>
              <button disabled className="w-full text-left px-3.5 py-2 hover:bg-slate-50 text-slate-600 cursor-not-allowed text-[11px] font-mono">
                SaaS Portal Ledger
              </button>
              <div className="border-t border-slate-100 my-1"></div>
              <button
                onClick={() => {
                  setCurrentUser(null);
                }}
                className="w-full text-left px-3.5 py-2 text-rose-600 hover:bg-rose-50 cursor-pointer font-bold text-[11px]"
              >
                Sign Out Session
              </button>
            </div>
          )}
        </div>

      </div>
    </header>
  );
}
