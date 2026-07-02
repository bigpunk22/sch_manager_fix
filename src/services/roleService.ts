/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { supabaseClient } from '../lib/supabase/client';
import { AuditApiService } from '../features/audit/api/auditService';
import { AuditAction } from '../features/audit/types';

export interface CustomRole {
  id: string; // matches the role "code" (e.g. "school_admin" or a custom role "role_123")
  name: string;
  description: string;
  permissions: string[];
  isSystem?: boolean; // System roles cannot be deleted
}

let rolesCache: Record<string, CustomRole[]> = {};
let rolesLoaded: Record<string, boolean> = {};

export const loadRolesFromSupabase = async (tenantId: string): Promise<CustomRole[]> => {
  if (!supabaseClient) return [];
  try {
    const { data: rolesData, error: rolesErr } = await supabaseClient
      .from('roles')
      .select(`
        id,
        name,
        code,
        description,
        is_system,
        school_id,
        role_permissions (
          permissions (
            code
          )
        )
      `);

    if (rolesErr || !rolesData) {
      console.error('Error loading roles from Supabase:', rolesErr);
      return [];
    }

    // Filter roles for the active tenant (either global OR specific to this school)
    const filteredRolesData = rolesData.filter((r: any) => !r.school_id || r.school_id === tenantId);

    const customRoles: CustomRole[] = filteredRolesData.map((r: any) => {
      const permCodes: string[] = [];
      if (r.role_permissions) {
        r.role_permissions.forEach((rp: any) => {
          if (rp.permissions?.code) {
            permCodes.push(rp.permissions.code);
          }
        });
      }
      return {
        id: r.code,
        name: r.name,
        description: r.description || '',
        permissions: permCodes,
        isSystem: r.is_system
      };
    });

    rolesCache[tenantId] = customRoles;
    rolesLoaded[tenantId] = true;
    return customRoles;
  } catch (err) {
    console.error('Failed to load roles from Supabase:', err);
    return [];
  }
};

export const roleService = {
  /**
   * Retrieves the current list of roles configured for a specific Tenant.
   */
  getRolesForTenant: (tenantId: string): CustomRole[] => {
    if (!rolesLoaded[tenantId]) {
      loadRolesFromSupabase(tenantId).catch(err => {
        console.error('Background roles load failed:', err);
      });
    }
    return rolesCache[tenantId] || [];
  },

  /**
   * Saves or updates a custom role for a specific tenant scope inside Supabase.
   */
  saveRole: async (tenantId: string, role: CustomRole): Promise<CustomRole[]> => {
    if (!supabaseClient) return [];

    try {
      // 1. Check if role exists
      const { data: existingRoles } = await supabaseClient
        .from('roles')
        .select('*')
        .eq('code', role.id)
        .eq('school_id', tenantId);

      let roleDbId: string;
      const isNew = !existingRoles || existingRoles.length === 0;

      if (isNew) {
        // Create new role
        const { data: newRole, error } = await supabaseClient
          .from('roles')
          .insert({
            school_id: tenantId,
            name: role.name,
            code: role.id,
            description: role.description,
            is_system: !!role.isSystem
          })
          .select()
          .single();

        if (error) throw error;
        roleDbId = newRole.id;
      } else {
        // Update existing role
        const { data: updatedRole, error } = await supabaseClient
          .from('roles')
          .update({
            name: role.name,
            description: role.description,
            is_system: !!role.isSystem
          })
          .eq('id', existingRoles[0].id)
          .select()
          .single();

        if (error) throw error;
        roleDbId = updatedRole.id;
      }

      // 2. Synchronize role_permissions
      // Fetch available permission mappings
      const { data: allPerms } = await supabaseClient
        .from('permissions')
        .select('id, code');

      if (allPerms) {
        // Delete legacy mappings
        await supabaseClient
          .from('role_permissions')
          .delete()
          .eq('role_id', roleDbId);

        // Bulk map new permission entries
        const recordsToInsert = role.permissions
          .map(permCode => {
            const match = allPerms.find(p => p.code === permCode);
            return match ? { role_id: roleDbId, permission_id: match.id } : null;
          })
          .filter(Boolean);

        if (recordsToInsert.length > 0) {
          await supabaseClient
            .from('role_permissions')
            .insert(recordsToInsert);
        }
      }

      // 3. Refresh cache
      const updatedList = await loadRolesFromSupabase(tenantId);

      // Audit logs
      AuditApiService.logAction({
        schoolId: tenantId,
        action: isNew ? AuditAction.ROLE_CREATED : AuditAction.ROLE_UPDATED,
        entityName: 'roles',
        entityId: role.id,
        oldValue: isNew ? null : existingRoles[0],
        newValue: role,
      });

      window.dispatchEvent(new Event('sms_permissions_updated'));
      return updatedList;
    } catch (err) {
      console.error('Error saving role to Supabase:', err);
      return roleService.getRolesForTenant(tenantId);
    }
  },

  /**
   * Deletes a custom role from the tenant database.
   */
  deleteRole: async (tenantId: string, roleId: string): Promise<CustomRole[]> => {
    if (!supabaseClient) return [];

    try {
      const { data: existingRoles } = await supabaseClient
        .from('roles')
        .select('*')
        .eq('code', roleId)
        .eq('school_id', tenantId);

      if (existingRoles && existingRoles.length > 0) {
        const deletedObj = existingRoles[0];
        
        await supabaseClient
          .from('roles')
          .delete()
          .eq('id', deletedObj.id);

        AuditApiService.logAction({
          schoolId: tenantId,
          action: AuditAction.ROLE_DELETED,
          entityName: 'roles',
          entityId: roleId,
          oldValue: deletedObj,
          newValue: { deleted: true },
        });
      }

      const updatedList = await loadRolesFromSupabase(tenantId);
      window.dispatchEvent(new Event('sms_permissions_updated'));
      return updatedList;
    } catch (err) {
      console.error('Error deleting role from Supabase:', err);
      return roleService.getRolesForTenant(tenantId);
    }
  },

  /**
   * Restores roles back to original settings in database.
   */
  resetRoles: async (tenantId: string): Promise<CustomRole[]> => {
    // Delete custom tenant-specific roles so they fallback to global roles
    if (supabaseClient) {
      await supabaseClient
        .from('roles')
        .delete()
        .eq('school_id', tenantId);
    }
    const updatedList = await loadRolesFromSupabase(tenantId);
    window.dispatchEvent(new Event('sms_permissions_updated'));
    return updatedList;
  }
};
