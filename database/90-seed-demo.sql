USE SupportDesk;
GO

IF NOT EXISTS (SELECT 1 FROM dbo.users WHERE normalized_email = UPPER('employee@demo.com'))
BEGIN
  SET IDENTITY_INSERT dbo.users ON;
  INSERT INTO dbo.users(user_id, full_name, email, password_hash, role, department)
  VALUES
    (101, N'John Employee', N'employee@demo.com', N'scrypt$16384$8$1$UDJLyiVIGg2vDGJAqyCcvg$Pm7ghmX9k-u4SCjX1ZaySdYoOD0oDGnfB_kUve46ZtEvvv19n0fjxpRPHP0ToLshvHdkCnFTRAyfPFW2ogm8-A', 'employee', N'Finance'),
    (201, N'Mike Engineer', N'engineer@demo.com', N'scrypt$16384$8$1$AKiFCxCbC7dRCJrHorGp3w$sQZY4uRsGOHQLrXkw-H1nMY4TZ6Bl2tAF-F41_75R9_fDgyss-CNh1hVuPzwXVo3jX6xyEd229R57DW5tLeqAg', 'support_engineer', N'IT Support'),
    (301, N'Priya Admin', N'admin@demo.com', N'scrypt$16384$8$1$mOxjYHIMMBdEjsVDPar5Ag$2DvVolmNBLJfDRUung2IpaQRDJlYw86VuEM14XWSV1uLTl0D5OWawY-03ZlxsbNTU8pJBtS85mTlWWEX5XKRhg', 'administrator', N'IT Operations');
  SET IDENTITY_INSERT dbo.users OFF;
END;
GO

IF NOT EXISTS (SELECT 1 FROM dbo.tickets)
BEGIN
  SET IDENTITY_INSERT dbo.tickets ON;
  INSERT INTO dbo.tickets
    (ticket_id, title, description, category, priority, status, created_by, assigned_to, last_updated_by, created_at, updated_at, resolved_at, closed_at)
  VALUES
    (1001, N'Unable to access VPN', N'The VPN client displays a timeout while connecting to the corporate network.', 'Network', 'High', 'OPEN', 101, NULL, 101, DATEADD(HOUR, -6, SYSUTCDATETIME()), DATEADD(HOUR, -6, SYSUTCDATETIME()), NULL, NULL),
    (1002, N'Outlook mailbox is not syncing', N'New messages are visible in webmail but not in the Outlook desktop client.', 'Email', 'Medium', 'IN_PROGRESS', 101, 201, 201, DATEADD(DAY, -1, SYSUTCDATETIME()), DATEADD(HOUR, -3, SYSUTCDATETIME()), NULL, NULL),
    (1003, N'Install approved reporting software', N'Please install the approved reporting application on the finance workstation.', 'Software', 'Low', 'RESOLVED', 101, 201, 201, DATEADD(DAY, -2, SYSUTCDATETIME()), DATEADD(DAY, -1, SYSUTCDATETIME()), DATEADD(DAY, -1, SYSUTCDATETIME()), NULL);
  SET IDENTITY_INSERT dbo.tickets OFF;

  INSERT INTO dbo.ticket_comments(ticket_id, commented_by, comment_text, is_internal)
  VALUES
    (1001, 101, N'I restarted the VPN client, but the timeout still occurs.', 0),
    (1002, 201, N'I am checking the cached Outlook profile and mailbox connectivity.', 0);
END;
GO
