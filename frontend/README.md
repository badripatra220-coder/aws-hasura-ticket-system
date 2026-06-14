# Frontend

React/TypeScript single-page application. Nginx serves the production bundle and proxies authentication and GraphQL requests over one browser origin.

The access token remains in memory. Session restoration uses a rotating HttpOnly refresh cookie. UI restrictions improve usability, while Hasura permissions remain the security boundary.
