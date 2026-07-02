# @license
# SPDX-License-Identifier: Apache-2.0

# 🏫 Phase 10: Production-Grade Hardening & Scalability Manual

This manual drafts the comprehensive deployment architecture, multi-tenant safety structures, caching strategies, CI/CD pipeline, and hosting recommendations to transition the SaaS School Management System into an enterprise production environment.

---

## 🗺️ 1. Complete SaaS Deployment Architecture

Our production topology is built on a private microservices cluster, fronted by a hardened, cache-optimized load balancing proxy.

```
       [ CLIENTS: WEB BROWSER/MOBILE ]
                     │ (HTTPS Only - TLS 1.3)
                     ▼
             [ HARDENED NGINX GATEWAY ] 
          (Rate Limiting & Static Asset Caches)
                     │
         ┌───────────┴───────────┐ [Private Routing]
         ▼                       ▼
   [ App Instance 1 ]       [ App Instance 2 ]  <--- Auto Scaling ECS Nodes
         │                       │
      ┌──┴───────────────────────┴──┐
      ▼                             ▼
[ REDIS CLUSTER ]           [ POSTGRES PRIMARY ]  <--- isolated by RLS Policies
 (Session cache, TTL)        (ReadOnly Replica for analytical logs)
```

### Key Components:
1. **Nginx Ingress Edge**: Functions as reverse proxy, handles TLS terminations, issues rate limiting, and issues anti-buffering constraints before proxying messages to node instances.
2. **Horizontal Application Cluster**: Express/Node servers running state-free, containerized inside Amazon ECS or Google Cloud Run, auto-scaling up and down dynamically depending on active CPU thresholds (65%).
3. **Redis Cluster (Session & Buffer)**: Accelerates API response rates, keeps a billing status database cache in memory, and acts as transient registry.
4. **PostgreSQL Relational Primary**: Persistent tenant datasets managed securely within individual namespaces or column isolation with Postgres Row-Level Security (RLS) dynamically locked to thread transactions.

---

## 🔒 2. Absolute Multi-Tenant Safety & Security Middleware Chain

Standard cloud architectures must guarantee **irreversible tenant separation** so that no user can trace or intercept the database registers of another school segment.

### The 5 Security Boundary Safeguards:
Every request transmitted to the SaaS API is evaluated by these five sequential middlewares before a route handler can return a response:

1. **Gate 1: Cryptographic JWT Auth Check**
   * Decodes tokens of format `Bearer <JWT>`. Validate key signatures using high-entropy secret configurations.
   * Pulls the user’s identity attributes, role (`role`), and cryptographically bound tenant context (`schoolId`).
2. **Gate 2: Dynamic Tenant Context Resolution**
   * Verifies the request’s header `X-Tenant-ID`. Matches this value directly against the decoded claim inside the authenticated token.
   * If a conflict exists (user is signed in to `school-a` but tries to query `school-b` data), the transaction is killed instantly as malicious tampering.
   * Maps client connections to the database using context session pointers (`pg_client.set_config('app.current_school_id', tenantId)`).
3. **Gate 3: RBAC Role Authorization Control**
   * Evaluates user authorizations against the target action parameter (e.g. `scores:write`).
   * Blocks the call immediately with an HTTP 430 status block if the role lacks permission.
4. **Gate 4: Active Tenant Invoicing Compliance Guard**
   * Intercepts incoming queries and inspects the client's current subscription status inside Redis.
   * If the school status is `SUSPENDED`, all write and generic read channels are blocked immediately.
   * Exception is made for specific `/api/v1/finance/payments/*` routes so that suspended administrators can settle outstanding balances.
5. **Gate 5: Accelerated API Redis Caching Query**
   * If the query is a `GET` request, Nginx / Redis returns a cached copy if the specific key is found.
   * Saves database CPU load cycles.

---

## 🏎️ 3. Performance & Scalability Optimization Guide

SaaS systems see dynamic spikes during peak school terms—particularly in grading releases, timetabling, and registration cycles.

| Optimization Action | Component | Implementation Technique |
| :--- | :--- | :--- |
| **Row Level Security Indices** | PostgreSQL | Define indexes on `(school_id, user_id)` and `(school_id, class_id)`. Optimizes lookup times down to sub-milliseconds. |
| **Active Caching** | Redis | Cache GET outcomes for 60-second windows. Invalidate cache instantly whenever writing POST/PUT requests affecting that model context. |
| **Large-Dataset Pagination** | Node REST API | Enforce cursor-based pagination parameters (`limit`, `nextCursor`) across students directory, scores grids, and billing ledgers. |
| **Static Assets Offloading** | Nginx / CDN | Configure Nginx long-term cache thresholds (`expires 1y`) and offload CSS/JS/images to global Content Delivery Networks. |

---

## 📊 4. System Logging & Telemetry Design

Our telemetry system formats all logs into **machine-readable JSON outputs** to enable direct integration into monitoring collectors like Datadog, ELK, or Prometheus.

### Schema Spec layout:
```json
{
  "timestamp": "2026-05-31T15:00:00Z",
  "level": "INFO",
  "message": "Student scorecard created successfully",
  "service": "school-management-saas-api",
  "tenantId": "school-prep-99",
  "userId": "teacher-john-doe",
  "action": "RECORD_SCORE",
  "metadata": {
    "subject": "Chemistry",
    "assessmentType": "EXAM",
    "pointsEarned": 95
  }
}
```

### Sanitization of Personal Identifiable Information (PII):
The logging middleware automatically runs a regex sanitizing filter checking all keys. Any properties containing secrets, credit card hashes, student dates of birth, or text containing keyword `password` or `token` are automatically masked with `[HIDDEN / SENSITIVE_PII_SANITIZED]`.

---

## 📈 5. Comprehensive Web Cloud Hosting Architecture Plan

We recommend utilizing **AWS Web Services** or **Google Cloud Platform** for production setups due to their reliable support for container orchestration and auto-scaling resources.

### Sizing and Budget Matrix (AWS Infrastructure Costing)

| Server Segment | AWS Service Model | Computational Specifics | Estimated Monthly Cost |
| :--- | :--- | :--- | :--- |
| **Inbound Load Edge** | Application Load Balancer (+ AWS WAF Shield) | SSL terminations, Route mapping | $30.00 / month |
| **Horizontal Containers** | Amazon ECS (AWS Fargate) | 3x Tasks: 1 vCPU, 2GB RAM minimum | $60.00 / month |
| **Caching Layer** | Amazon ElastiCache (Redis) | cache.t4g.micro (HA Multi-AZ) | $20.00 / month |
| **Durable DBMS Database** | Amazon RDS for PostgreSQL | db.t4g.medium (2 vCPUs, 4GB RAM) | $55.00 / month |
| **Object Registries** | Amazon S3 (+ AWS CloudFront CDN) | Storage of logos, report PDFs, images | $10.00 / month |
| **Monitoring Dashboard** | Amazon CloudWatch / Datadog | Metrics aggregates, logs stream indexers | $15.00 / month |
| **TOTALS SUITE** | | **SaaS Cluster Sandbox Bundle** | **~$190.00 / month** |
