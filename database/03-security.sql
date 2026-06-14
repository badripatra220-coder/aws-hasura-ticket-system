USE master;
GO

IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = N'hasura_app')
  EXEC(N'CREATE LOGIN [hasura_app] WITH PASSWORD = N''$(HASURA_DB_PASSWORD)'', CHECK_POLICY = ON, CHECK_EXPIRATION = OFF');
ELSE
  EXEC(N'ALTER LOGIN [hasura_app] WITH PASSWORD = N''$(HASURA_DB_PASSWORD)''');
GO

IF NOT EXISTS (SELECT 1 FROM sys.server_principals WHERE name = N'auth_app')
  EXEC(N'CREATE LOGIN [auth_app] WITH PASSWORD = N''$(AUTH_DB_PASSWORD)'', CHECK_POLICY = ON, CHECK_EXPIRATION = OFF');
ELSE
  EXEC(N'ALTER LOGIN [auth_app] WITH PASSWORD = N''$(AUTH_DB_PASSWORD)''');
GO

USE SupportDesk;
GO

IF USER_ID(N'hasura_app') IS NULL CREATE USER [hasura_app] FOR LOGIN [hasura_app];
IF USER_ID(N'auth_app') IS NULL CREATE USER [auth_app] FOR LOGIN [auth_app];
GO

GRANT CONNECT TO [hasura_app];
GRANT VIEW DEFINITION TO [hasura_app];
GRANT SELECT, INSERT, UPDATE ON SCHEMA::dbo TO [hasura_app];
DENY SELECT ON OBJECT::dbo.refresh_tokens TO [hasura_app];
DENY INSERT, UPDATE ON OBJECT::dbo.refresh_tokens TO [hasura_app];
DENY SELECT ON OBJECT::dbo.auth_audit_log TO [hasura_app];
DENY INSERT, UPDATE ON OBJECT::dbo.auth_audit_log TO [hasura_app];
DENY SELECT(password_hash, failed_login_count, locked_until) ON OBJECT::dbo.users TO [hasura_app];
DENY UPDATE ON OBJECT::dbo.users TO [hasura_app];

GRANT CONNECT TO [auth_app];
GRANT SELECT ON OBJECT::dbo.users TO [auth_app];
GRANT UPDATE(failed_login_count, locked_until, last_login_at) ON OBJECT::dbo.users TO [auth_app];
GRANT INSERT, SELECT, UPDATE ON OBJECT::dbo.refresh_tokens TO [auth_app];
GRANT INSERT ON OBJECT::dbo.auth_audit_log TO [auth_app];
GO
