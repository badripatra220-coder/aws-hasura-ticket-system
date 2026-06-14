# Database

The SQL Server migration set is idempotent and creates:

- Users with scrypt password hashes and account-state columns
- Tickets, comments, ticket history, refresh tokens, and authentication audit logs
- Constraints, indexes, row-version columns, and update/audit triggers
- Separate least-privilege SQL logins for Hasura and the authentication service

`90-seed-demo.sql` is optional local-development data. Do not enable it in a real environment.
