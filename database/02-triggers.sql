USE SupportDesk;
GO

CREATE OR ALTER TRIGGER dbo.TR_tickets_audit
ON dbo.tickets
AFTER UPDATE
AS
BEGIN
  SET NOCOUNT ON;
  IF TRIGGER_NESTLEVEL() > 1 RETURN;

  UPDATE target
  SET
    updated_at = SYSUTCDATETIME(),
    resolved_at = CASE
      WHEN inserted_row.status IN ('RESOLVED', 'CLOSED') THEN COALESCE(inserted_row.resolved_at, target.resolved_at, SYSUTCDATETIME())
      ELSE NULL
    END,
    closed_at = CASE
      WHEN inserted_row.status = 'CLOSED' THEN COALESCE(inserted_row.closed_at, target.closed_at, SYSUTCDATETIME())
      ELSE NULL
    END
  FROM dbo.tickets AS target
  INNER JOIN inserted AS inserted_row ON inserted_row.ticket_id = target.ticket_id;

  INSERT INTO dbo.ticket_history(ticket_id, field_name, old_value, new_value, changed_by)
  SELECT i.ticket_id, changes.field_name, changes.old_value, changes.new_value, i.last_updated_by
  FROM inserted AS i
  INNER JOIN deleted AS d ON d.ticket_id = i.ticket_id
  CROSS APPLY (VALUES
    ('status', CAST(d.status AS NVARCHAR(500)), CAST(i.status AS NVARCHAR(500))),
    ('priority', CAST(d.priority AS NVARCHAR(500)), CAST(i.priority AS NVARCHAR(500))),
    ('assigned_to', CAST(d.assigned_to AS NVARCHAR(500)), CAST(i.assigned_to AS NVARCHAR(500)))
  ) AS changes(field_name, old_value, new_value)
  WHERE ISNULL(changes.old_value, N'<NULL>') <> ISNULL(changes.new_value, N'<NULL>');
END;
GO

CREATE OR ALTER TRIGGER dbo.TR_users_updated_at
ON dbo.users
AFTER UPDATE
AS
BEGIN
  SET NOCOUNT ON;
  IF TRIGGER_NESTLEVEL() > 1 RETURN;
  UPDATE target
  SET updated_at = SYSUTCDATETIME()
  FROM dbo.users AS target
  INNER JOIN inserted AS source ON source.user_id = target.user_id;
END;
GO
