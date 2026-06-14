USE SupportDesk;
GO

IF OBJECT_ID(N'dbo.schema_migrations', N'U') IS NULL
BEGIN
  CREATE TABLE dbo.schema_migrations (
    migration_id VARCHAR(100) NOT NULL PRIMARY KEY,
    applied_at DATETIME2(3) NOT NULL CONSTRAINT DF_schema_migrations_applied_at DEFAULT SYSUTCDATETIME()
  );
END;
GO

IF NOT EXISTS (SELECT 1 FROM dbo.schema_migrations WHERE migration_id = '001_core_schema')
BEGIN
  CREATE TABLE dbo.users (
    user_id INT IDENTITY(100,1) NOT NULL CONSTRAINT PK_users PRIMARY KEY,
    full_name NVARCHAR(120) NOT NULL,
    email NVARCHAR(180) NOT NULL,
    normalized_email AS UPPER(LTRIM(RTRIM(email))) PERSISTED,
    password_hash NVARCHAR(300) NOT NULL,
    role VARCHAR(40) NOT NULL,
    department NVARCHAR(100) NULL,
    is_active BIT NOT NULL CONSTRAINT DF_users_is_active DEFAULT 1,
    failed_login_count INT NOT NULL CONSTRAINT DF_users_failed_login_count DEFAULT 0,
    locked_until DATETIME2(3) NULL,
    last_login_at DATETIME2(3) NULL,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_users_created_at DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2(3) NOT NULL CONSTRAINT DF_users_updated_at DEFAULT SYSUTCDATETIME(),
    row_version ROWVERSION NOT NULL,
    CONSTRAINT CK_users_role CHECK (role IN ('employee', 'support_engineer', 'administrator')),
    CONSTRAINT CK_users_email_length CHECK (LEN(LTRIM(RTRIM(email))) BETWEEN 5 AND 180),
    CONSTRAINT CK_users_full_name_length CHECK (LEN(LTRIM(RTRIM(full_name))) BETWEEN 2 AND 120)
  );

  CREATE UNIQUE INDEX UX_users_normalized_email ON dbo.users(normalized_email);
  CREATE INDEX IX_users_role_active ON dbo.users(role, is_active);

  CREATE TABLE dbo.tickets (
    ticket_id INT IDENTITY(1000,1) NOT NULL CONSTRAINT PK_tickets PRIMARY KEY,
    title NVARCHAR(200) NOT NULL,
    description NVARCHAR(4000) NOT NULL,
    category VARCHAR(60) NOT NULL,
    priority VARCHAR(20) NOT NULL,
    status VARCHAR(30) NOT NULL CONSTRAINT DF_tickets_status DEFAULT 'OPEN',
    created_by INT NOT NULL,
    assigned_to INT NULL,
    last_updated_by INT NOT NULL,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_tickets_created_at DEFAULT SYSUTCDATETIME(),
    updated_at DATETIME2(3) NOT NULL CONSTRAINT DF_tickets_updated_at DEFAULT SYSUTCDATETIME(),
    resolved_at DATETIME2(3) NULL,
    closed_at DATETIME2(3) NULL,
    row_version ROWVERSION NOT NULL,
    CONSTRAINT FK_tickets_created_by FOREIGN KEY (created_by) REFERENCES dbo.users(user_id),
    CONSTRAINT FK_tickets_assigned_to FOREIGN KEY (assigned_to) REFERENCES dbo.users(user_id),
    CONSTRAINT FK_tickets_last_updated_by FOREIGN KEY (last_updated_by) REFERENCES dbo.users(user_id),
    CONSTRAINT CK_tickets_title_length CHECK (LEN(LTRIM(RTRIM(title))) BETWEEN 5 AND 200),
    CONSTRAINT CK_tickets_description_length CHECK (LEN(LTRIM(RTRIM(description))) BETWEEN 10 AND 4000),
    CONSTRAINT CK_tickets_category CHECK (category IN ('Hardware', 'Software', 'Network', 'Email', 'Access', 'Other')),
    CONSTRAINT CK_tickets_priority CHECK (priority IN ('Low', 'Medium', 'High', 'Critical')),
    CONSTRAINT CK_tickets_status CHECK (status IN ('OPEN', 'IN_PROGRESS', 'RESOLVED', 'CLOSED'))
  );

  CREATE INDEX IX_tickets_created_by_created_at ON dbo.tickets(created_by, created_at DESC);
  CREATE INDEX IX_tickets_assigned_to_status ON dbo.tickets(assigned_to, status, updated_at DESC);
  CREATE INDEX IX_tickets_status_priority ON dbo.tickets(status, priority, updated_at DESC);

  CREATE TABLE dbo.ticket_comments (
    comment_id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_ticket_comments PRIMARY KEY,
    ticket_id INT NOT NULL,
    commented_by INT NOT NULL,
    comment_text NVARCHAR(2000) NOT NULL,
    is_internal BIT NOT NULL CONSTRAINT DF_ticket_comments_is_internal DEFAULT 0,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_ticket_comments_created_at DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_ticket_comments_ticket FOREIGN KEY (ticket_id) REFERENCES dbo.tickets(ticket_id) ON DELETE CASCADE,
    CONSTRAINT FK_ticket_comments_user FOREIGN KEY (commented_by) REFERENCES dbo.users(user_id),
    CONSTRAINT CK_ticket_comments_length CHECK (LEN(LTRIM(RTRIM(comment_text))) BETWEEN 1 AND 2000)
  );

  CREATE INDEX IX_ticket_comments_ticket_created_at ON dbo.ticket_comments(ticket_id, created_at);

  CREATE TABLE dbo.ticket_history (
    history_id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_ticket_history PRIMARY KEY,
    ticket_id INT NOT NULL,
    field_name VARCHAR(40) NOT NULL,
    old_value NVARCHAR(500) NULL,
    new_value NVARCHAR(500) NULL,
    changed_by INT NOT NULL,
    changed_at DATETIME2(3) NOT NULL CONSTRAINT DF_ticket_history_changed_at DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_ticket_history_ticket FOREIGN KEY (ticket_id) REFERENCES dbo.tickets(ticket_id) ON DELETE CASCADE,
    CONSTRAINT FK_ticket_history_changed_by FOREIGN KEY (changed_by) REFERENCES dbo.users(user_id)
  );

  CREATE INDEX IX_ticket_history_ticket_changed_at ON dbo.ticket_history(ticket_id, changed_at DESC);

  CREATE TABLE dbo.refresh_tokens (
    token_id UNIQUEIDENTIFIER NOT NULL CONSTRAINT PK_refresh_tokens PRIMARY KEY,
    user_id INT NOT NULL,
    token_hash CHAR(64) NOT NULL,
    expires_at DATETIME2(3) NOT NULL,
    revoked_at DATETIME2(3) NULL,
    replaced_by_token_id UNIQUEIDENTIFIER NULL,
    user_agent NVARCHAR(512) NULL,
    ip_address VARCHAR(64) NULL,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_refresh_tokens_created_at DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_refresh_tokens_user FOREIGN KEY (user_id) REFERENCES dbo.users(user_id) ON DELETE CASCADE,
    CONSTRAINT FK_refresh_tokens_replacement FOREIGN KEY (replaced_by_token_id) REFERENCES dbo.refresh_tokens(token_id)
  );

  CREATE UNIQUE INDEX UX_refresh_tokens_hash ON dbo.refresh_tokens(token_hash);
  CREATE INDEX IX_refresh_tokens_user_active ON dbo.refresh_tokens(user_id, expires_at) INCLUDE (revoked_at);

  CREATE TABLE dbo.auth_audit_log (
    audit_id INT IDENTITY(1,1) NOT NULL CONSTRAINT PK_auth_audit_log PRIMARY KEY,
    user_id INT NULL,
    event_type VARCHAR(50) NOT NULL,
    success BIT NOT NULL,
    ip_address VARCHAR(64) NULL,
    user_agent NVARCHAR(512) NULL,
    details NVARCHAR(1000) NULL,
    created_at DATETIME2(3) NOT NULL CONSTRAINT DF_auth_audit_log_created_at DEFAULT SYSUTCDATETIME(),
    CONSTRAINT FK_auth_audit_log_user FOREIGN KEY (user_id) REFERENCES dbo.users(user_id)
  );

  CREATE INDEX IX_auth_audit_log_created_at ON dbo.auth_audit_log(created_at DESC);
  CREATE INDEX IX_auth_audit_log_user_created_at ON dbo.auth_audit_log(user_id, created_at DESC);

  INSERT INTO dbo.schema_migrations(migration_id) VALUES ('001_core_schema');
END;
GO
