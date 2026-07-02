import React, { useEffect, useState } from 'react';
import { Navigate } from 'react-router-dom';
import { supabaseClient } from '../lib/supabase/client';

export function SuperAdminRoute({ children }: { children: React.ReactNode }) {
  const [isAllowed, setIsAllowed] = useState<boolean | null>(null);

  useEffect(() => {
    async function checkRole() {
      if (!supabaseClient) {
        setIsAllowed(false);
        return;
      }
      const { data: sessionData } = await supabaseClient.auth.getSession();
      if (!sessionData?.session?.user) {
        setIsAllowed(false);
        return;
      }
      
      const { data, error } = await supabaseClient
         .from('user_roles')
         .select('roles(code)')
         .eq('user_id', sessionData.session.user.id);
         
      if (error || !data) {
        setIsAllowed(false);
        return;
      }
      
      const hasSuperAdmin = data.some((r: any) => r.roles?.code === 'super_admin');
      setIsAllowed(hasSuperAdmin);
    }
    checkRole();
  }, []);

  if (isAllowed === null) {
    return <div className="p-8 text-center text-gray-500">Verifying security context...</div>;
  }

  if (!isAllowed) {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}
