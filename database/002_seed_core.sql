-- Core RBAC + system settings (run after 001_schema.sql)

INSERT INTO roles (id, code, name, scope_type, description) VALUES
(1, 'SUPER_ADMIN', 'Super Admin', 'GLOBAL', 'Full platform access'),
(2, 'TENANT_ADMIN', 'Tenant Admin', 'TENANT', 'Manage tenant, events, and team'),
(3, 'EVENT_MANAGER', 'Event Manager', 'TENANT', 'Manage assigned events end-to-end'),
(4, 'BOOTH_MANAGER', 'Booth Manager', 'TENANT', 'Manage booths and leads'),
(5, 'COUNSELLOR', 'Counsellor', 'TENANT', 'Manage counselling rooms'),
(6, 'SUPPORT_AGENT', 'Support Agent', 'TENANT', 'Help desk and support rooms'),
(7, 'ANALYST', 'Analyst / Viewer', 'TENANT', 'Read-only analytics'),
(8, 'STUDENT', 'Registered Student', 'TENANT', 'Event visitor'),
(9, 'PARENT', 'Parent / Guest', 'TENANT', 'Event visitor')
ON DUPLICATE KEY UPDATE name=VALUES(name);

INSERT INTO permissions (id, code, name, module_name, description) VALUES
(1, 'admin.tenants.view', 'View tenants', 'admin', NULL),
(2, 'admin.tenants.manage', 'Manage tenants', 'admin', NULL),
(3, 'admin.platform.view', 'Platform analytics', 'admin', NULL),
(4, 'admin.audit.view', 'View audit logs', 'admin', NULL),
(5, 'admin.settings.manage', 'System settings', 'admin', NULL),
(10, 'tenant.profile.view', 'View tenant profile', 'tenant', NULL),
(11, 'tenant.profile.manage', 'Manage tenant profile', 'tenant', NULL),
(12, 'tenant.users.view', 'View users', 'tenant', NULL),
(13, 'tenant.users.manage', 'Manage users', 'tenant', NULL),
(14, 'events.view', 'View events', 'events', NULL),
(15, 'events.manage', 'Manage events', 'events', NULL),
(16, 'events.delete', 'Delete events', 'events', NULL),
(17, 'zones.manage', 'Manage zones', 'zones', NULL),
(18, 'partners.manage', 'Manage partners', 'partners', NULL),
(19, 'booths.manage', 'Manage booths', 'booths', NULL),
(20, 'rooms.manage', 'Manage rooms', 'rooms', NULL),
(21, 'sessions.manage', 'Manage sessions', 'sessions', NULL),
(22, 'speakers.manage', 'Manage speakers', 'speakers', NULL),
(23, 'registrations.view', 'View registrations', 'registrations', NULL),
(24, 'registrations.manage', 'Manage registrations', 'registrations', NULL),
(25, 'forms.manage', 'Manage lead forms', 'forms', NULL),
(26, 'leads.view', 'View leads', 'leads', NULL),
(27, 'leads.manage', 'Manage leads', 'leads', NULL),
(28, 'faqs.manage', 'Manage FAQs', 'faqs', NULL),
(29, 'announcements.manage', 'Manage announcements', 'announcements', NULL),
(30, 'media.manage', 'Manage media', 'media', NULL),
(31, 'analytics.view', 'View analytics', 'analytics', NULL),
(32, 'callbacks.manage', 'Manage callbacks', 'callbacks', NULL),
(33, 'sections.manage', 'Manage event sections', 'sections', NULL)
ON DUPLICATE KEY UPDATE name=VALUES(name);

-- SUPER_ADMIN: all
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT 1, id FROM permissions;

-- TENANT_ADMIN: all except global admin perms
INSERT IGNORE INTO role_permissions (role_id, permission_id)
SELECT 2, id FROM permissions WHERE code NOT LIKE 'admin.%';

-- EVENT_MANAGER
INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES
(3, 10), (3, 14), (3, 15), (3, 17), (3, 18), (3, 19), (3, 20), (3, 21), (3, 22),
(3, 23), (3, 24), (3, 25), (3, 26), (3, 27), (3, 28), (3, 29), (3, 30), (3, 31), (3, 32), (3, 33);

-- BOOTH_MANAGER
INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES
(4, 10), (4, 14), (4, 19), (4, 26), (4, 27), (4, 31);

-- COUNSELLOR
INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES
(5, 10), (5, 14), (5, 20), (5, 26), (5, 27), (5, 32), (5, 31);

-- SUPPORT_AGENT
INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES
(6, 10), (6, 14), (6, 20), (6, 28), (6, 29), (6, 26), (6, 27), (6, 32), (6, 31);

-- ANALYST
INSERT IGNORE INTO role_permissions (role_id, permission_id) VALUES
(7, 10), (7, 14), (7, 23), (7, 26), (7, 31);

-- STUDENT / PARENT: no admin permissions (public APIs only)

INSERT INTO system_settings (setting_key, setting_value_json, description) VALUES
('feature_flags', JSON_OBJECT('whatsapp', false, 'queue', false, 'slots', false), 'Phase-2 feature placeholders')
ON DUPLICATE KEY UPDATE description=VALUES(description);
