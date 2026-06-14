# Code-level production architecture

```mermaid
flowchart LR
    U[Browser / Postman] -->|HTTPS| N[Frontend Nginx]
    N -->|/api/auth| A[Fastify authentication service]
    N -->|/v1/graphql + Bearer JWT| H[Hasura GraphQL Engine]
    A -->|least-privilege SQL account| M[(Microsoft SQL Server)]
    H -->|role-filtered SQL account| M
    H --> P[(PostgreSQL metadata database)]
    D[Database migration job] --> M
    HM[Hasura metadata job] --> H

    subgraph Security
      J[HS256 signed access token]
      R[Opaque refresh token in HttpOnly cookie]
      HP[Hasura row and column permissions]
    end

    A --> J
    A --> R
    J --> H
    H --> HP
```

## Request flow

1. The browser sends credentials to the authentication service through the same-origin Nginx proxy.
2. The authentication service validates the scrypt password hash in SQL Server.
3. A short-lived JWT is returned in memory. An opaque rotating refresh token is stored in an HttpOnly, SameSite cookie.
4. Frontend GraphQL calls include the JWT. The Hasura admin secret is never sent to the browser.
5. Hasura validates the JWT and enforces row and column permissions for the embedded role and user ID.
6. SQL Server constraints, triggers, and indexes enforce database integrity and maintain ticket history.
