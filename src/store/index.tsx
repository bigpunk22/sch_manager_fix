/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { createContext, useContext, useState, useEffect, ReactNode } from 'react';
import { Tenant, User, Notification } from '../types';
import { supabaseClient } from '../lib/supabase/client';
import { superAdminService } from '../modules/super-admin/services/superAdminService';

interface PlatformContextType {
  activeTenant: Tenant | null;
  currentUser: User | null;
  tenants: Tenant[];
  notifications: Notification[];
  markNotificationAsRead: (id: string) => void;
  markAllNotificationsAsRead: () => void;
  isLoading: boolean;
  setCurrentUser: (user: User | null) => void;
  setActiveTenant: (tenant: Tenant | null) => void;
  updateTenant: (tenantId: string, updates: Partial<Tenant>) => void;
  syncTenants: () => void;
}

const PlatformContext = createContext<PlatformContextType | undefined>(undefined);

export function PlatformProvider({ children }: { children: ReactNode }) {
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeTenant, setActiveTenant] = useState<Tenant | null>(null);
  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [notifications, setNotifications] = useState<Notification[]>([]);

  useEffect(() => {
    // Determine user and tenant via Supabase connection
    const initializeAuth = async () => {
      try {
        if (supabaseClient) {
          const { data: { session } } = await supabaseClient.auth.getSession();
          
          if (session?.user) {
            await resolveUser(session.user.id, session.user.email || '');
          } else {
            setCurrentUser(null);
            setActiveTenant(null);
          }
        }
      } catch (err) {
        console.error('Failed to initialize session from Supabase:', err);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();

    let authListener: any = null;
    if (supabaseClient) {
      const { data } = supabaseClient.auth.onAuthStateChange(async (event, session) => {
        if (session?.user) {
          await resolveUser(session.user.id, session.user.email || '');
        } else {
          setCurrentUser(null);
          setActiveTenant(null);
        }
      });
      authListener = data;
    }

    return () => {
      if (authListener) {
        authListener.subscription.unsubscribe();
      }
    };
  }, []);

  const resolveUser = async (userId: string, email: string) => {
    try {
      if (!supabaseClient) return;
      const { data: profiles, error: profileErr } = await supabaseClient
        .from('users')
        .select('*, schools(*)')
        .eq('id', userId)
        .limit(1);

      if (profileErr || !profiles || profiles.length === 0) {
        setCurrentUser(null);
        setActiveTenant(null);
        return;
      }

      const dbUser = profiles[0];
      
      let resolvedRole = 'teacher';
      let permissionsList: string[] = [];
      const { data: userRoles } = await supabaseClient
        .from('user_roles')
        .select(`
          roles (
            code,
            role_permissions (
              permissions (
                code
              )
            )
          )
        `)
        .eq('user_id', userId);
        
      if (userRoles && userRoles.length > 0) {
        const found = userRoles as any[];
        if (found[0]?.roles?.code) {
          resolvedRole = found[0].roles.code;
        }
        
        // Flatten permissions into string array
        found.forEach((userRoleEntry: any) => {
           if (userRoleEntry?.roles?.role_permissions) {
             userRoleEntry.roles.role_permissions.forEach((rp: any) => {
                if (rp.permissions?.code) {
                   permissionsList.push(rp.permissions.code);
                }
             })
           }
        });
        
        // Also if they are super_admin, we can add a magic '*' permission or handle it in usePermission
        // We will just let usePermission natively check if the user is 'super_admin' or not.
      }

      const appUser: User = {
        id: dbUser.id,
        tenantId: dbUser.school_id,
        name: `${dbUser.first_name} ${dbUser.last_name}`,
        email: dbUser.email,
        role: resolvedRole as any,
        permissions: permissionsList,
      };

      setCurrentUser(appUser);

      if (dbUser.schools) {
        setActiveTenant({
          id: dbUser.schools.id,
          code: dbUser.schools.subdomain.toUpperCase(),
          name: dbUser.schools.name,
          subdomain: dbUser.schools.subdomain,
          tier: dbUser.schools.settings?.tier || 'basic',
          status: dbUser.schools.status || 'active',
          billingState: 'ACTIVE',
          createdAt: dbUser.schools.created_at,
          isOnboarded: true,
          onboardingStep: 10
        });
      }

    } catch (e) {
      console.error('Resolution error:', e);
    }
  };

  const syncTenants = () => {
    try {
      const schools = superAdminService.getSchools();
      const mappedTenants: Tenant[] = schools.map((school) => ({
        id: school.id,
        code: school.code,
        name: school.name,
        subdomain: school.id.replace(/^t-/, ''),
        logoUrl: school.logoUrl,
        tier: 'basic',
        status: school.status === 'SUSPENDED' ? 'suspended' : 'active',
        billingState: school.status,
        createdAt: new Date().toISOString(),
        isOnboarded: true,
        onboardingStep: 10,
      }));
      setTenants(mappedTenants);
    } catch (err) {
      console.error('Failed to sync tenants:', err);
    }
  };

  useEffect(() => {
    syncTenants();
  }, []);

  const markNotificationAsRead = (id: string) => {
    setNotifications((prev) => prev.map((n) => (n.id === id ? { ...n, read: true } : n)));
  };

  const markAllNotificationsAsRead = () => {
    setNotifications((prev) => prev.map((n) => ({ ...n, read: true })));
  };

  const updateTenant = (tenantId: string, updates: Partial<Tenant>) => {
    setActiveTenant((prev) => {
      if (prev && prev.id === tenantId) {
        return { ...prev, ...updates };
      }
      return prev;
    });
    setTenants((prev) =>
      prev.map((t) => (t.id === tenantId ? { ...t, ...updates } : t))
    );
  };

  const value: PlatformContextType = {
    activeTenant,
    currentUser,
    tenants,
    notifications,
    markNotificationAsRead,
    markAllNotificationsAsRead,
    isLoading,
    setCurrentUser,
    setActiveTenant,
    updateTenant,
    syncTenants,
  };

  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-slate-50"><p className="text-sm font-mono text-slate-500">Initializing Session...</p></div>;
  }

  return (
    <PlatformContext.Provider value={value}>
      {children}
    </PlatformContext.Provider>
  );
}

export function usePlatform() {
  const context = useContext(PlatformContext);
  if (!context) {
    throw new Error('usePlatform must be run within a PlatformProvider');
  }
  return context;
}

