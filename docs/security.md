# Security design

## Implemented in code

- Password hashing with scrypt, unique salts, and timing-safe verification
- Generic login failures, rate limiting, account lockout after repeated failures, and authentication audit records
- Short-lived JWT access tokens with issuer and audience validation
- Opaque rotating refresh tokens stored as SHA-256 hashes in SQL Server
- HttpOnly, SameSite refresh cookie; Secure mode is enabled in the Kubernetes configuration
- Refresh-token replay response revokes all active refresh tokens for that user
- Hasura role and session-variable permissions at row, column, and operation level
- Separate least-privilege SQL logins for Hasura and the authentication service
- No Hasura admin secret or database credential in browser code
- Request-body limits, security headers, sensitive-log redaction, non-root containers, read-only filesystems, probes, and network policies
- CI linting, strict TypeScript, tests, CodeQL, dependency updates, and immutable container-tag workflow

## Deployment responsibilities

- Generate high-entropy secrets through AWS Secrets Manager, External Secrets Operator, SOPS, or another approved system.
- Terminate TLS at an ingress/load balancer and keep `COOKIE_SECURE=true`.
- Restrict access to the Hasura admin secret and rotate it after administrative use.
- Back up and restore both SQL Server application data and PostgreSQL Hasura metadata.
- Run container-image and dependency scanning in CI.
- Centralize logs and alerts without recording credentials or tokens.
- Perform threat modelling, penetration testing, load testing, and disaster-recovery exercises before serving real users.
