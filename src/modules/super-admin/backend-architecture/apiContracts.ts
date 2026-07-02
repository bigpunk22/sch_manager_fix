/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

/**
 * Declares the standard API Route Specification for the school SaaS system backend.
 * These endpoints enforce server-side multi-tenant header isolation and robust RBAC checks.
 */

export interface ApiEndpointSpec {
  path: string;
  method: 'GET' | 'POST' | 'PUT' | 'DELETE' | 'PATCH';
  description: string;
  requiredPermission: string;
  isolationScope: 'TENANT_ISOLATED' | 'GLOBAL_SYSTEM_WIDE';
  requestBodySchema?: string;
  responseSchemaPayload: string;
}

export const API_SPECIFICATION: Record<string, ApiEndpointSpec[]> = {
  auth: [
    {
      path: '/api/v1/auth/login',
      method: 'POST',
      description: 'Exchange email/password credentials for signed JWT with schoolId claims.',
      requiredPermission: 'public',
      isolationScope: 'TENANT_ISOLATED',
      requestBodySchema: '{ email: string; password_hash: string; tenant_header: string; }',
      responseSchemaPayload: '{ token: string; user: { id: string; email: string; role: string; schoolId: string; }; }'
    },
    {
      path: '/api/v1/auth/logout',
      method: 'POST',
      description: 'Terminates active session token and clears secure cookie registries.',
      requiredPermission: 'public',
      isolationScope: 'TENANT_ISOLATED',
      responseSchemaPayload: '{ status: "success" }'
    }
  ],
  tenants: [
    {
      path: '/api/v1/tenants',
      method: 'GET',
      description: 'Fetch schools matching filter selectors in the system catalog.',
      requiredPermission: 'tenants:read',
      isolationScope: 'GLOBAL_SYSTEM_WIDE',
      responseSchemaPayload: 'School[]'
    },
    {
      path: '/api/v1/tenants/:id',
      method: 'GET',
      description: 'Search exact school metrics and status.',
      requiredPermission: 'tenants:read',
      isolationScope: 'GLOBAL_SYSTEM_WIDE',
      responseSchemaPayload: 'School'
    },
    {
      path: '/api/v1/tenants',
      method: 'POST',
      description: 'Provision a new school workspace in the multi-tenant grid.',
      requiredPermission: 'tenants:create',
      isolationScope: 'GLOBAL_SYSTEM_WIDE',
      requestBodySchema: '{ name: string; studentCount: number; status: string; }',
      responseSchemaPayload: 'School'
    },
    {
      path: '/api/v1/tenants/:id/status',
      method: 'PATCH',
      description: 'Perform a manual administrative state override (ACTIVE/GRACE/SUSPENDED).',
      requiredPermission: 'tenants:update',
      isolationScope: 'GLOBAL_SYSTEM_WIDE',
      requestBodySchema: '{ status: "ACTIVE" | "GRACE" | "SUSPENDED" | "OVERDUE" }',
      responseSchemaPayload: 'School'
    }
  ],
  students: [
    {
      path: '/api/v1/students',
      method: 'GET',
      description: 'Fetch student records belonging to the isolated school context.',
      requiredPermission: 'students:read',
      isolationScope: 'TENANT_ISOLATED',
      responseSchemaPayload: 'Student[]'
    },
    {
      path: '/api/v1/students',
      method: 'POST',
      description: 'Register a new student within the authenticated school database constraints.',
      requiredPermission: 'students:write',
      isolationScope: 'TENANT_ISOLATED',
      requestBodySchema: '{ firstName: string; lastName: string; dateOfBirth: string; classId?: string; admissionNumber: string; }',
      responseSchemaPayload: 'Student'
    },
    {
      path: '/api/v1/students/:id/class',
      method: 'PATCH',
      description: 'Transfer student into a different active classroom segment.',
      requiredPermission: 'students:write',
      isolationScope: 'TENANT_ISOLATED',
      requestBodySchema: '{ classId: string }',
      responseSchemaPayload: 'Student'
    }
  ],
  academics: [
    {
      path: '/api/v1/academics/scores',
      method: 'GET',
      description: 'Query student evaluation metrics and assessments.',
      requiredPermission: 'scores:read',
      isolationScope: 'TENANT_ISOLATED',
      responseSchemaPayload: 'Score[]'
    },
    {
      path: '/api/v1/academics/scores',
      method: 'POST',
      description: 'Record academic scores for an assessment type.',
      requiredPermission: 'scores:write',
      isolationScope: 'TENANT_ISOLATED',
      requestBodySchema: '{ studentId: string; academicPeriodId: string; subject: string; assessmentType: string; pointsEarned: number; maxPoints: number; }',
      responseSchemaPayload: 'Score'
    },
    {
      path: '/api/v1/academics/scores/:id/publish',
      method: 'POST',
      description: 'Release grades visibility to parents and student portal views.',
      requiredPermission: 'scores:write',
      isolationScope: 'TENANT_ISOLATED',
      responseSchemaPayload: '{ scoreId: string; isPublished: true }'
    }
  ],
  finance: [
    {
      path: '/api/v1/finance/payments',
      method: 'GET',
      description: 'Load historical school fee transactions inside the isolated tenant ledger.',
      requiredPermission: 'finance:read',
      isolationScope: 'TENANT_ISOLATED',
      responseSchemaPayload: 'Payment[]'
    },
    {
      path: '/api/v1/finance/payments/confirm',
      method: 'POST',
      description: 'Lock in bank wire settlement. Validates parameters, moves state to PAID, logs audit trail.',
      requiredPermission: 'finance:write',
      isolationScope: 'GLOBAL_SYSTEM_WIDE',
      requestBodySchema: '{ invoiceId: string; referenceNumber: string; verifiedByUserId: string; amount: number; }',
      responseSchemaPayload: '{ success: true; invoiceStatus: "PAID"; payment: Payment }'
    }
  ],
  billing: [
    {
      path: '/api/v1/billing/invoices',
      method: 'GET',
      description: 'Retrieve platform billing receipts.',
      requiredPermission: 'billing:invoice:read',
      isolationScope: 'GLOBAL_SYSTEM_WIDE',
      responseSchemaPayload: 'Invoice[]'
    },
    {
      path: '/api/v1/billing/invoices/generate',
      method: 'POST',
      description: 'Initialize a manual invoice. Connects headcount configurations with the standard pricing grid.',
      requiredPermission: 'billing:invoice:create',
      isolationScope: 'GLOBAL_SYSTEM_WIDE',
      requestBodySchema: '{ schoolId: string; academicPeriodId: string; activeStudentsCount: number; ratePerStudent: number; }',
      responseSchemaPayload: 'Invoice'
    },
    {
      path: '/api/v1/billing/cron-daemon',
      method: 'POST',
      description: 'Cron Daemon entrance. Loops over GRACE-period records and suspends those passing deadlines.',
      requiredPermission: 'system:cron',
      isolationScope: 'GLOBAL_SYSTEM_WIDE',
      responseSchemaPayload: '{ expiredCount: number; suspendedTenantIds: string[] }'
    },
    {
      path: '/api/v1/billing/instructions',
      method: 'POST',
      description: 'Configure available wiring instruction rules globally or localized.',
      requiredPermission: 'billing:instructions:create',
      isolationScope: 'GLOBAL_SYSTEM_WIDE',
      requestBodySchema: '{ scope: "global" | "school"; scopeId?: string; type: string; title: string; details: string; }',
      responseSchemaPayload: 'PaymentInstruction'
    }
  ],
  audit: [
    {
      path: '/api/v1/audit/logs',
      method: 'GET',
      description: 'Query audit details. Filter by action, target entity, or search keyword queries.',
      requiredPermission: 'audit:read',
      isolationScope: 'GLOBAL_SYSTEM_WIDE',
      responseSchemaPayload: 'AuditLog[]'
    }
  ],
  events: [
    {
      path: '/api/v1/events/stream',
      method: 'GET',
      description: 'Historical trace log recording core state transition triggers.',
      requiredPermission: 'events:read',
      isolationScope: 'GLOBAL_SYSTEM_WIDE',
      responseSchemaPayload: 'ServiceEventPayload[]'
    }
  ]
};
