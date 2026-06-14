# Hasura metadata

The metadata tracks only application tables and defines role-based permissions for:

- `employee`: own tickets and public comments only
- `support_engineer`: unassigned tickets or tickets assigned to the current engineer
- `administrator`: all application records, excluding authentication secrets

The browser never receives the Hasura admin secret. Hasura validates JWT access tokens issued by the authentication service.
