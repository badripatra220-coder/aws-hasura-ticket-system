# Production checklist

- [ ] Replace every `CHANGE_ME` value and disable demo seeding.
- [ ] Use a domain, TLS certificate, and `COOKIE_SECURE=true`.
- [ ] Store secrets outside Git and mount them at runtime.
- [ ] Replace placeholder GHCR organization and image tags in Kubernetes manifests.
- [ ] Use immutable image digests for controlled releases.
- [ ] Provision managed or backed-up persistent storage.
- [ ] Configure database backups and test a restore.
- [ ] Apply Hasura metadata in CI/CD and fail on inconsistent metadata.
- [ ] Configure centralized logs, metrics, traces, and alerts.
- [ ] Run API authorization tests for every role.
- [ ] Run load tests and define SLOs, timeout budgets, and capacity thresholds.
- [ ] Review account lockout and password policy with the organization.
- [ ] Configure WAF/rate controls at the public edge.
- [ ] Complete vulnerability scanning and penetration testing.
