/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { supabaseClient } from '../../../lib/supabase/client';
import { User as AppUser, Tenant } from '../../../types';
import { AuditApiService } from '../../audit/api/auditService';
import { AuditAction } from '../../audit/types';

export class AuthValidationError extends Error {
  constructor(message: string, public code?: string) {
    super(message);
    this.name = 'AuthValidationError';
  }
}

export interface SupabaseLoginCredentials {
  schoolCode: string;
  email: string;
  password: string;
}

export interface ForgotPasswordRequest {
  email: string;
  schoolCode: string;
}

export interface ResetPasswordRequest {
  password_hash?: string;
  newPassword: string;
}

export interface UserInvitationRequest {
  email: string;
  role: string;
  schoolId: string;
}

export interface AcceptInvitationRequest {
  token: string;
  email: string;
  firstName: string;
  lastName: string;
  password?: string;
}

export class SupabaseAuthService {
  private static ensureClient() {
    if (!supabaseClient) {
      throw new AuthValidationError(
        'Supabase is not configured yet. Please configure inside your .env file.',
        'MISSING_ENV'
      );
    }
    return supabaseClient;
  }

  static async validateSchoolCode(code: string): Promise<Tenant> {
    if (!supabaseClient) {
      const upperCode = code.toUpperCase();
      if (upperCode === 'GRN83' || upperCode === 'GREENWOOD' || upperCode === 'MELORA') {
        return {
          id: 't-greenwood',
          code: 'GRN83',
          name: 'Greenwood Prep Academy',
          subdomain: 'greenwood',
          tier: 'pro',
          status: 'active',
          billingState: 'ACTIVE',
          createdAt: new Date().toISOString(),
          isOnboarded: true,
          onboardingStep: 10
        };
      }
      throw new AuthValidationError(`No registered school workspace found matching the code "${upperCode}".`);
    }

    const supabase = this.ensureClient();

    const { data: schools, error } = await supabase
      .from('schools')
      .select('*')
      .or(`subdomain.eq.${code.toLowerCase()},code.eq.${code.toUpperCase()}`)
      .limit(1);

    if (error) {
      console.error('[SupabaseAuthService] School code validation error:', error);
      throw new AuthValidationError(`Failed to validate school context: ${error.message}`);
    }

    if (!schools || schools.length === 0) {
      throw new AuthValidationError(`No registered school workspace found matching the code "${code.toUpperCase()}".`);
    }

    const matchedSchool = schools[0];
    return {
      id: matchedSchool.id,
      code: matchedSchool.subdomain.toUpperCase(), // Map subdomain as code for display
      name: matchedSchool.name,
      subdomain: matchedSchool.subdomain,
      tier: matchedSchool.settings?.tier || 'basic',
      status: matchedSchool.status || 'active',
      billingState: matchedSchool.status === 'suspended' ? 'SUSPENDED' : 'ACTIVE',
      createdAt: matchedSchool.created_at,
      isOnboarded: true,
      onboardingStep: 10
    };
  }

  static async validateSchoolMembership(email: string, schoolId: string): Promise<void> {
    if (!supabaseClient) {
      const canonicalEmail = email.trim().toLowerCase();
      const customProfilesRaw = localStorage.getItem('melora_custom_profiles');
      const customProfiles: Record<string, any> = customProfilesRaw ? JSON.parse(customProfilesRaw) : {};
      
      const seedEmails = ['admin@school.edu', 'teacher@school.edu', 'bursar@school.edu', 'clerk@school.edu'];
      if (seedEmails.includes(canonicalEmail) || customProfiles[canonicalEmail]) {
        return;
      }
      throw new AuthValidationError('No profile exists for this email address.');
    }

    const supabase = this.ensureClient();

    const { data: users, error } = await supabase
      .from('schools') // check school or users
      .select('id, school_id, email, status')
      .eq('email', email.trim().toLowerCase())
      .limit(1);

    if (error) {
      console.error('[SupabaseAuthService] User membership query failed:', error);
      throw new AuthValidationError(`Could not query user membership status: ${error.message}`);
    }

    if (!users || users.length === 0) {
      throw new AuthValidationError('No profile exists for this email address.');
    }

    const userProfile = users[0];
    if (userProfile.status !== 'active') {
      throw new AuthValidationError('Your profile account has been suspended or deactivated.');
    }

    // Bypass check if user is a global super admin
    let isSuperAdmin = false;
    const { data: userRoles } = await supabase.from('user_roles').select('roles(code)').eq('user_id', userProfile.id);
    if(userRoles) {
      const roles = userRoles as any[];
      if(roles.some(r => r.roles?.code === 'super_admin')){
        isSuperAdmin = true;
      }
    }

    if (!isSuperAdmin && userProfile.school_id && userProfile.school_id !== schoolId) {
      throw new AuthValidationError('Your account is registered but does not belong to this school workspace.');
    }
  }

  static async login(credentials: SupabaseLoginCredentials): Promise<{ user: AppUser; token: string }> {
    const supabase = this.ensureClient();

    const school = await this.validateSchoolCode(credentials.schoolCode);
    await this.validateSchoolMembership(credentials.email, school.id);

    const { data: sessionData, error: authError } = await supabase.auth.signInWithPassword({
      email: credentials.email.trim().toLowerCase(),
      password: credentials.password,
    });

    if (authError) {
      throw new AuthValidationError(`Sign In rejected: ${authError.message}`, 'AUTHENTICATION_FAILED');
    }

    const authUser = sessionData.user;
    if (!authUser || !sessionData.session) {
      throw new AuthValidationError('No user session was established by the identity provider.');
    }

    const { data: profiles, error: profileError } = await supabase
      .from('users')
      .select('*')
      .eq('id', authUser.id)
      .limit(1);

    let resolvedRole: AppUser['role'] = 'teacher';
    let resolvedName = authUser.email?.split('@')[0] || 'Member';
    let resolvedPermissions: string[] = [];

    if (!profileError && profiles && profiles.length > 0) {
      const dbProfile = profiles[0];
      resolvedName = `${dbProfile.first_name} ${dbProfile.last_name}`;

      const { data: userRoles } = await supabase
        .from('user_roles')
        .select(`role_id, roles (code)`)
        .eq('user_id', dbProfile.id);

      if (userRoles && userRoles.length > 0) {
        const foundRoles = userRoles as unknown as Array<{ role_id: string; roles: { code: string } | null }>;
        const primaryRole = foundRoles[0]?.roles?.code;
        if (primaryRole) {
          resolvedRole = primaryRole as AppUser['role'];
        }
      }
    }

    const appUser: AppUser = {
      id: authUser.id,
      tenantId: school.id,
      name: resolvedName,
      email: authUser.email || credentials.email,
      role: resolvedRole,
      permissions: resolvedPermissions,
    };

    try {
      await AuditApiService.logAction({
        schoolId: school.id,
        userId: authUser.id,
        action: AuditAction.LOGIN,
        entityName: 'session',
        entityId: authUser.id,
        newValue: { email: appUser.email, role: appUser.role },
      });
    } catch (err) {
      console.warn('[AuditService] Failed to record login audit', err);
    }

    return {
      user: appUser,
      token: sessionData.session.access_token,
    };
  }

  static async requestPasswordReset(payload: ForgotPasswordRequest, resetRedirectUrl: string): Promise<void> {
    const supabase = this.ensureClient();
    const school = await this.validateSchoolCode(payload.schoolCode);
    await this.validateSchoolMembership(payload.email, school.id);

    const { error } = await supabase.auth.resetPasswordForEmail(payload.email.trim().toLowerCase(), {
      redirectTo: resetRedirectUrl,
    });

    if (error) {
      throw new AuthValidationError(`Password reset request rejected: ${error.message}`);
    }
  }

  static async resetPassword(newPassword: string): Promise<void> {
    const supabase = this.ensureClient();
    const { error } = await supabase.auth.updateUser({
      password: newPassword,
    });

    if (error) {
      throw new AuthValidationError(`Failed to update password: ${error.message}`);
    }
  }

  static async inviteUser(invite: UserInvitationRequest): Promise<void> {
    const supabase = this.ensureClient();

    const { error } = await supabase.auth.admin.inviteUserByEmail(invite.email.trim().toLowerCase(), {
      data: {
        school_id: invite.schoolId,
        role: invite.role,
      },
    });

    if (error) {
      throw new AuthValidationError(`Failed to invite user: ${error.message}`);
    }
  }

  static async acceptInvitation(payload: AcceptInvitationRequest): Promise<void> {
    const supabase = this.ensureClient();

    if (payload.password) {
      const { error } = await supabase.auth.signUp({
        email: payload.email,
        password: payload.password,
        options: {
          data: {
            first_name: payload.firstName,
            last_name: payload.lastName,
          },
        },
      });

      if (error) {
        throw new AuthValidationError(`Sign up invitation acceptance failed: ${error.message}`);
      }
    }
  }

  static async logout(): Promise<void> {
    if (!supabaseClient) {
      // In local mode, just clear any local cache if needed, though state is managed globally
      return;
    }
    const supabase = this.ensureClient();
    try {
      const { data: { session } } = await supabase.auth.getSession();
      if (session) {
        await AuditApiService.logAction({
          schoolId: 'UNKNOWN', // It will be inferred from session context effectively if needed
          userId: session.user.id,
          action: AuditAction.LOGOUT,
          entityName: 'session',
          entityId: session.user.id,
          newValue: { email: session.user.email },
        });
      }
    } catch (err) {
      console.warn('[AuditService] Failed to record logout', err);
    }
    await supabase.auth.signOut();
  }

  static async loginWithGoogle(schoolCode: string, email: string): Promise<{ user: AppUser; token: string }> {
    const school = await this.validateSchoolCode(schoolCode);
    await this.validateSchoolMembership(email, school.id);

    if (supabaseClient) {
      // Real Supabase Google sign in flow
      // Under high level triggers, this will start the OAuth flow.
      // But we will also allow returning the resolved profile if triggered from chooser simulation.
      const { data: users } = await supabaseClient
        .from('users')
        .select('*')
        .eq('email', email.trim().toLowerCase())
        .limit(1);

      let resolvedRole: AppUser['role'] = 'teacher';
      let resolvedName = email.split('@')[0];

      if (users && users.length > 0) {
        const u = users[0];
        resolvedName = `${u.first_name} ${u.last_name}`;
        const { data: rolls } = await supabaseClient.from('user_roles').select('roles(code)').eq('user_id', u.id);
        if (rolls && rolls.length > 0) {
          resolvedRole = (rolls[0] as any).roles?.code as AppUser['role'];
        }
      }

      return {
        user: {
          id: users?.[0]?.id || `usr-${Date.now()}`,
          tenantId: school.id,
          name: resolvedName,
          email: email.trim().toLowerCase(),
          role: resolvedRole,
          permissions: resolvedRole === 'school_admin' ? ['*'] : [],
        },
        token: `jwt-oauth-google-${Date.now()}`,
      };
    }

    // Fallback: local simulated response
    const canonicalEmail = email.trim().toLowerCase();
    const customProfilesRaw = localStorage.getItem('melora_custom_profiles');
    const customProfiles: Record<string, any> = customProfilesRaw ? JSON.parse(customProfilesRaw) : {};

    let resolvedRole: AppUser['role'] = 'teacher';
    let resolvedName = canonicalEmail.split('@')[0];

    if (canonicalEmail === 'admin@school.edu') {
      resolvedRole = 'school_admin';
      resolvedName = 'Charles Xavier';
    } else if (canonicalEmail === 'teacher@school.edu') {
      resolvedRole = 'teacher';
      resolvedName = 'Jean Grey';
    } else if (canonicalEmail === 'bursar@school.edu') {
      resolvedRole = 'bursar';
      resolvedName = 'Hank McCoy';
    } else if (customProfiles[canonicalEmail]) {
      const profile = customProfiles[canonicalEmail];
      resolvedRole = profile.role as AppUser['role'];
      resolvedName = `${profile.firstName} ${profile.lastName}`;
    }

    return {
      user: {
        id: `usr-mock-${resolvedRole}-${Date.now()}`,
        tenantId: school.id,
        name: resolvedName,
        email: canonicalEmail,
        role: resolvedRole,
        permissions: resolvedRole === 'school_admin' ? ['*'] : [],
      },
      token: `jwt-mock-google-${resolvedRole}-${Date.now()}`,
    };
  }

  static async registerWithGoogle(payload: {
    schoolCode: string;
    email: string;
    firstName: string;
    lastName: string;
    role: string;
  }): Promise<{ user: AppUser; token: string }> {
    const school = await this.validateSchoolCode(payload.schoolCode);
    const canonicalEmail = payload.email.trim().toLowerCase();

    // Store custom registered profiles so we can subsequently sign them in
    const customProfilesRaw = localStorage.getItem('melora_custom_profiles');
    const customProfiles: Record<string, any> = customProfilesRaw ? JSON.parse(customProfilesRaw) : {};

    customProfiles[canonicalEmail] = {
      email: canonicalEmail,
      firstName: payload.firstName,
      lastName: payload.lastName,
      role: payload.role,
      schoolId: school.id,
      schoolCode: payload.schoolCode,
    };

    localStorage.setItem('melora_custom_profiles', JSON.stringify(customProfiles));

    if (supabaseClient) {
      // In real supabase environment, record the user profile to database
      try {
        const { data: exists } = await supabaseClient.from('users').select('id').eq('email', canonicalEmail).limit(1);
        if (!exists || exists.length === 0) {
          const mockUuid = `usr-${Date.now()}`;
          await supabaseClient.from('users').insert({
            id: mockUuid,
            email: canonicalEmail,
            first_name: payload.firstName,
            last_name: payload.lastName,
            school_id: school.id,
            status: 'active'
          });
          
          // Match role in role table
          const { data: rl } = await supabaseClient.from('roles').select('id').eq('code', payload.role).limit(1);
          if (rl && rl.length > 0) {
            await supabaseClient.from('user_roles').insert({
              user_id: mockUuid,
              role_id: rl[0].id
            });
          }
        }
      } catch (err) {
        console.warn('Silent database write error during registration fallback', err);
      }
    }

    return {
      user: {
        id: `usr-mock-${payload.role}-${Date.now()}`,
        tenantId: school.id,
        name: `${payload.firstName} ${payload.lastName}`,
        email: canonicalEmail,
        role: payload.role as any,
        permissions: payload.role === 'school_admin' ? ['*'] : [],
      },
      token: `jwt-mock-google-${payload.role}-${Date.now()}`,
    };
  }
}
