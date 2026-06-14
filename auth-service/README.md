# Authentication service

Fastify/TypeScript service responsible for credential verification, JWT access tokens, rotating refresh cookies, account lockout, and authentication audit events.

The service is intentionally separate from Hasura. It does not proxy arbitrary GraphQL requests and never sends the Hasura admin secret to the browser.
