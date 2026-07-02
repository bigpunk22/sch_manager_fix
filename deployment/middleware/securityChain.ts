/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { Request, Response, NextFunction } from 'express';

// -----------------------------------------------------------------------------
// TYPE DEFINITIONS & SECURITY MODEL CONTRACTS
// -----------------------------------------------------------------------------

export type UserRole = 'SUPER_ADMIN' | 'SCHOOL_ADMIN' | 'TEACHER' | 'STUDENT' | 'PARENT';
export type BillingStatus = 'ACTIVE' | 'GRACE' | 'SUSPENDED' | 'OVERDUE';

export interface SecurityPrincipal {
  userId: string;
  email: string;
  schoolId: string; // Dynamic bound tenant isolated at JWT generation time
  role: UserRole;
}

// Extend typical Express Request context with secure fields
export interface HardenedRequest extends Request {
  principal?: SecurityPrincipal;
  tenantId?: string;
  isCacheHit?: boolean;
}

// -----------------------------------------------------------------------------
// SECURE MEMORY/REDIS CLIENT INTERFACE MOCK
// -----------------------------------------------------------------------------
interface SimpleCacheClient {
  get: (key: string) => Promise<string | null>;
  set: (key: string, val: string, expireSeconds?: number) => Promise<void>;
  del: (key: string) => Promise<void>;
}

// Standard mock for Redis operations in the architecture layer
export const redisCacheClient: SimpleCacheClient = {
  get: async (key) => null, // Placeholder for redis.get()
  set: async (key, val, exp) => {}, // Placeholder for redis.setex()
  del: async (key) => {} // Placeholder for redis.del()
};

// -----------------------------------------------------------------------------
// 1. AUTHENTICATION & CRYPTOGRAPHIC VERIFICATION CHECK
// -----------------------------------------------------------------------------
export function authenticateJwt(jwtSecret: string) {
  return async (req: HardenedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        res.status(401).json({
          status: 'FAIL',
          code: 'UNAUTHENTICATED',
          message: 'Secure channel authentication failed: Bearer token missing'
        });
        return;
      }

      const token = authHeader.split(' ')[1];
      
      // cryptographic verify simulation (e.g. jwt.verify(token, jwtSecret))
      const decoded = mockJwtVerify(token, jwtSecret);
      if (!decoded) {
        res.status(401).json({
          status: 'FAIL',
          code: 'INVALID_TOKEN',
          message: 'The token provided has expired or is cryptographically invalid'
        });
        return;
      }

      req.principal = decoded;
      next();
    } catch (err: any) {
      res.status(500).json({ status: 'ERROR', message: 'Internal auth service disruption' });
    }
  };
}

// -----------------------------------------------------------------------------
// 2. TENANT RESOLUTION & HEADER TAMPER BLOCKER
// -----------------------------------------------------------------------------
export function resolveAndIsolateTenant() {
  return async (req: HardenedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.principal) {
        res.status(401).json({ status: 'FAIL', message: 'Security principal missing from route thread' });
        return;
      }

      const jwtTenantId = req.principal.schoolId;
      const headerTenantId = req.headers['x-tenant-id'];

      // Admin bypass allowance: SUPER_ADMIN users can access system-wide endpoints
      if (req.principal.role === 'SUPER_ADMIN') {
        req.tenantId = (headerTenantId as string) || 'global-system';
        next();
        return;
      }

      // Block header tampering: If tenant ID is set in header and contradicts the cryptographically bound JWT token, deny!
      if (headerTenantId && headerTenantId !== jwtTenantId) {
        res.status(403).json({
          status: 'FAIL',
          code: 'CROSS_TENANT_TAMPER_BLOCK',
          message: 'Access Denied: Requested tenant context does not match user account claims.'
        });
        return;
      }

      // Securely bind the tenant ID context
      req.tenantId = jwtTenantId;

      // In production, bind app.current_school_id to the database connection context:
      // await dbClient.$queryRawUnsafe(`SET LOCAL app.current_school_id = '${req.tenantId}';`);

      next();
    } catch (err) {
      res.status(500).json({ status: 'ERROR', message: 'Tenant context mapping error' });
    }
  };
}

// -----------------------------------------------------------------------------
// 3. FINE-GRAINED ROLE-BASED ACCESS CONTROL (RBAC) CHECK
// -----------------------------------------------------------------------------
export const PERMISSION_MATRIX: Record<UserRole, string[]> = {
  SUPER_ADMIN: ['*'], // Super admin bypasses all scopes
  SCHOOL_ADMIN: [
    'school:read', 'school:write',
    'students:read', 'students:write',
    'staff:read', 'staff:write',
    'classes:read', 'classes:write',
    'scores:read', 'scores:write',
    'finance:read', 'reports:read'
  ],
  TEACHER: [
    'students:read', 'classes:read',
    'scores:read', 'scores:write'
  ],
  STUDENT: [
    'students:profile:read', 'classes:read', 'scores:read'
  ],
  PARENT: [
    'students:profile:read', 'scores:read'
  ]
};

export function checkRbacPermission(requiredAction: string) {
  return (req: HardenedRequest, res: Response, next: NextFunction): void => {
    if (!req.principal) {
      res.status(401).json({ status: 'FAIL', message: 'Authorization rejected: Security context not verified' });
      return;
    }

    const { role } = req.principal;
    const permissions = PERMISSION_MATRIX[role] || [];

    const isAuthorized = permissions.includes('*') || permissions.includes(requiredAction);
    if (!isAuthorized) {
      res.status(430).json({
        status: 'FAIL',
        code: 'RBAC_SECURITY_VIOLATION',
        message: `Tenant Security Authorization violation: Role '${role}' lacks clearance for actionScope '${requiredAction}'`
      });
      return;
    }

    next();
  };
}

// -----------------------------------------------------------------------------
// 4. SUSPENSION SECTOR: TENANT BILLING STATUS GUARD
// -----------------------------------------------------------------------------
export function enforceTenantBillingStatus() {
  return async (req: HardenedRequest, res: Response, next: NextFunction): Promise<void> => {
    try {
      if (!req.tenantId) {
        res.status(401).json({ status: 'FAIL', message: 'Incomplete request: Tenant unresolved' });
        return;
      }

      // Bypass checks for system accounts and super administrators
      if (req.principal?.role === 'SUPER_ADMIN') {
        next();
        return;
      }

      // Bypass rules for finance endpoints (schools must always be able to interact with billing to settle balances!)
      const isFinanceEndpoint = req.path.startsWith('/api/v1/finance/');
      if (isFinanceEndpoint) {
        next();
        return;
      }

      // Query Redis Cache to inspect billing status block instantly (saves DB load)
      const cacheKey = `billing:status:${req.tenantId}`;
      let status = await redisCacheClient.get(cacheKey) as BillingStatus | null;

      if (!status) {
        // Fallback to DB check
        status = await mockDatabaseBillingStatusQuery(req.tenantId);
        // Cache the status for 5 minutes with Redis to protect Postgres
        await redisCacheClient.set(cacheKey, status, 300);
      }

      if (status === 'SUSPENDED') {
        res.status(402).json({
          status: 'FAIL',
          code: 'WORKSPACE_SUSPENDED',
          message: 'Access Denied: This classroom environment is locked due to unpaid subscriber invoices. Please reach out to your School Billing Admin.'
        });
        return;
      }

      next();
    } catch (err) {
      res.status(500).json({ status: 'ERROR', message: 'Subscription guard routing failure' });
    }
  };
}

// -----------------------------------------------------------------------------
// 5. CACHED API ACCELERATION MIDDLEWARE (REDIS RESILIENT COMPONENT)
// -----------------------------------------------------------------------------
export function useRedisQueryCache(expireSeconds: number = 60) {
  return async (req: HardenedRequest, res: Response, next: NextFunction): Promise<void> => {
    // Only target query caching for GET requests to maintain consistency
    if (req.method !== 'GET') {
      next();
      return;
    }

    try {
      if (!req.tenantId) {
        next();
        return;
      }

      // Segment cache storage separated clean per isolated tenant to avoid accidental leaks!
      const cacheKey = `api:cache:${req.tenantId}:${req.originalUrl}`;
      const cachedResponse = await redisCacheClient.get(cacheKey);

      if (cachedResponse) {
        req.isCacheHit = true;
        // Return compressed JSON response payload instantly
        res.setHeader('X-Cache-Status', 'HIT');
        res.setHeader('Content-Type', 'application/json');
        res.status(200).send(cachedResponse);
        return;
      }

      // If cache missed, intercept res.json to populate Redis on response completion
      const originalJson = res.json.bind(res);
      res.json = (body: any): Response => {
        // Only cache successful OK payloads to prevent caching broken errors
        if (res.statusCode === 200) {
          redisCacheClient.set(cacheKey, JSON.stringify(body), expireSeconds).catch(console.error);
        }
        res.setHeader('X-Cache-Status', 'MISS');
        return originalJson(body);
      };

      next();
    } catch (err) {
      // Gracefully fall back to database queries in case Redis cluster goes offline (Resilience)
      console.error('[REDIS FAILSAFE TRIGGERED] Cache middleware offline, routing straight to SQL:', err);
      next();
    }
  };
}

// -----------------------------------------------------------------------------
// HARDENING SIMULATION SUB-ROUTINES
// -----------------------------------------------------------------------------
function mockJwtVerify(token: string, secret: string): SecurityPrincipal | null {
  if (token === 'expired-token') return null;
  if (token.includes('admin')) {
    return { userId: 'usr-adm-1', email: 'owner@saas.com', schoolId: 'tenant-school-xyz', role: 'SCHOOL_ADMIN' };
  }
  if (token.includes('teacher')) {
    return { userId: 'usr-teach-1', email: 'teacher@school.edu', schoolId: 'tenant-school-xyz', role: 'TEACHER' };
  }
  if (token.includes('super')) {
    return { userId: 'usr-super-1', email: 'super@system.com', schoolId: 'global-root', role: 'SUPER_ADMIN' };
  }
  return { userId: 'usr-stud-1', email: 'child@school.edu', schoolId: 'tenant-school-xyz', role: 'STUDENT' };
}

async function mockDatabaseBillingStatusQuery(tenantId: string): Promise<BillingStatus> {
  if (tenantId === 'suspended-school-demo') return 'SUSPENDED';
  return 'ACTIVE';
}
