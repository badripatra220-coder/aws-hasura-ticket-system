# Cloud-Native IT Support Ticket System

A code-level production implementation of an IT support ticket application using React, Fastify, Hasura GraphQL Engine, Microsoft SQL Server, PostgreSQL metadata storage, Docker, Kubernetes, and Postman.

## Classification

This repository is **production-style at the code and deployment-manifest level**. It contains real authentication, server-enforced authorization, secure session handling, database hardening, tests, CI, and container/Kubernetes controls. A real production launch still requires infrastructure reviews, managed secrets, TLS, backups, monitoring, load tests, and security testing.

## Architecture

```text
Browser / Postman
       |
       | HTTPS
       v
Frontend Nginx reverse proxy
       |------------------------------|
       | /api/auth                    | /v1/graphql + JWT
       v                              v
Fastify authentication service   Hasura GraphQL Engine
       |                              |
       | auth_app SQL login           | hasura_app SQL login
       +---------------> MSSQL <------+ 
                                      |
                                      v
                         PostgreSQL Hasura metadata
```

See [docs/architecture.md](docs/architecture.md) for the detailed flow.

## Implemented features

- Secure login with scrypt password hashing
- Account lockout and login audit log
- Short-lived JWT access tokens carrying Hasura claims
- Rotating opaque refresh tokens in HttpOnly cookies
- Refresh-token replay response
- Employee, support-engineer, and administrator roles
- Hasura row, column, insert, and update permissions
- Ticket dashboard, search, creation, details, assignment, status, priority, comments, and audit history
- SQL Server constraints, indexes, row versions, triggers, and separate least-privilege SQL users
- PostgreSQL for Hasura metadata
- Production React/TypeScript structure with Zod, React Hook Form, React Router, and TanStack Query
- Fastify/TypeScript authentication API with rate limits, security headers, log redaction, health checks, and graceful shutdown
- Multi-stage container builds and same-origin Nginx proxy
- Docker Compose health dependencies and persistent volumes
- Kubernetes StatefulSets, Deployments, Jobs, probes, resource controls, security contexts, PDBs, Ingress, and NetworkPolicies
- Postman collection, unit tests, strict type checking, CI, CodeQL, and Dependabot

## Repository structure

```text
.
├── auth-service/          # Fastify authentication and session service
├── frontend/              # React TypeScript application and Nginx proxy
├── database/              # SQL Server migrations, security and seed data
├── hasura/                # Metadata, permissions and metadata job image
├── kubernetes/base/       # Kustomize-ready deployment manifests
├── postman/               # Login and GraphQL API requests
├── docs/                  # Architecture, security and production checklist
├── scripts/               # Static repository verification
├── .github/workflows/     # CI, CodeQL and image publishing
└── compose.yaml           # Local integrated stack
```

## Local integrated run

Requirements:

- Docker Engine with Compose
- An x86-64 Intel/AMD host for the SQL Server Linux container
- At least 6 GB of available memory recommended for the complete local stack

Create runtime configuration:

```bash
cp .env.example .env
```

Replace every `CHANGE_ME` value. Use generated random values; do not reuse the sample values in a real environment.

Start the stack:

```bash
docker compose up --build -d
```

Open:

```text
http://localhost:3000
```

View logs:

```bash
docker compose logs -f --tail=200
```

Stop services:

```bash
docker compose down
```

To delete local database data as well:

```bash
docker compose down -v
```

## Local demo accounts

Demo seeding is controlled by `SEED_DEMO_DATA=true`. Disable it outside local development.

| Role | Email | Password |
|---|---|---|
| Employee | `employee@demo.com` | `Employee#2026` |
| Support engineer | `engineer@demo.com` | `Engineer#2026` |
| Administrator | `admin@demo.com` | `Admin#2026Secure` |

## Development commands

Authentication service:

```bash
cd auth-service
npm ci
npm run dev
```

Frontend:

```bash
cd frontend
npm ci
npm run dev
```

Run all code checks from the repository root:

```bash
npm run verify
python3 scripts/verify_repository.py
```

## Role enforcement

**Employee**

- Reads only tickets created by the current user.
- Creates tickets with `created_by` and `last_updated_by` preset from JWT session variables.
- Reads and adds public comments to owned tickets.
- Cannot update assignment, priority, or status.

**Support engineer**

- Reads unassigned tickets and tickets assigned to the current engineer.
- Can self-assign, return a ticket to the queue, change priority, and change status.
- Cannot assign a ticket to another engineer through the API.

**Administrator**

- Reads and operates on all application tickets.
- Can assign tickets to support engineers.
- Does not receive password hashes or refresh-token data through Hasura permissions.

## Postman

Import:

- `postman/Support-Desk-Production.postman_collection.json`
- `postman/Support-Desk-Local.postman_environment.json`

Run the login request first. Its test script saves the access token for subsequent GraphQL requests.

## Kubernetes

Read [kubernetes/README.md](kubernetes/README.md). The manifests intentionally contain placeholder registry names and hostname values. Do not apply the example secret file with real values committed to Git.

## Not included in this code release

- S3 ticket attachments
- Email/SMS notifications
- Enterprise identity provider integration
- CloudWatch/Prometheus dashboards
- Multi-region disaster recovery
- Business-specific SLA and escalation automation

These are later capabilities and do not weaken the implemented authentication and authorization model.

## Security

Read [docs/security.md](docs/security.md) and complete [docs/production-checklist.md](docs/production-checklist.md) before using real data.
