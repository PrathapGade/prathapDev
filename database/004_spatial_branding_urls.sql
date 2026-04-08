-- Optional: repoint demo tenant branding to same-origin /spatial-demo/* assets (reliable WebGL textures in 3D).
-- Apply from repo root: mysql -u ... virtual_event < database/004_spatial_branding_urls.sql

UPDATE tenants
SET logo_url = '/spatial-demo/tenant-logo.svg'
WHERE slug = 'wefundyourfuture' AND deleted_at IS NULL;

UPDATE events e
INNER JOIN tenants t ON t.id = e.tenant_id
SET e.banner_url = '/spatial-demo/event-hero.svg'
WHERE t.slug = 'wefundyourfuture' AND e.slug = 'virtual-education-loan-expo-india' AND e.deleted_at IS NULL;

UPDATE partners p
INNER JOIN tenants t ON t.id = p.tenant_id
SET p.logo_url = CASE
  WHEN p.name LIKE 'Summit%' THEN '/spatial-demo/partner-se.svg'
  WHEN p.name LIKE 'Scholar%' THEN '/spatial-demo/partner-sb.svg'
  WHEN p.name LIKE 'Global%' THEN '/spatial-demo/partner-gs.svg'
  ELSE '/spatial-demo/partner-pr.svg'
END
WHERE t.slug = 'wefundyourfuture' AND p.deleted_at IS NULL;

UPDATE booths b
INNER JOIN events e ON e.id = b.event_id
INNER JOIN tenants t ON t.id = e.tenant_id
SET b.banner_url = CASE b.slug
  WHEN 'summit-education-finance' THEN '/spatial-demo/booth-banner-a.svg'
  WHEN 'scholarbridge-loans' THEN '/spatial-demo/booth-banner-b.svg'
  WHEN 'globalstudy-credit' THEN '/spatial-demo/booth-banner-c.svg'
  WHEN 'pragati-student-loans' THEN '/spatial-demo/booth-banner-d.svg'
  WHEN 'refinance-desk' THEN '/spatial-demo/booth-banner-a.svg'
  WHEN 'international-programs' THEN '/spatial-demo/booth-banner-c.svg'
  ELSE b.banner_url
END
WHERE t.slug = 'wefundyourfuture' AND e.slug = 'virtual-education-loan-expo-india' AND b.deleted_at IS NULL;

UPDATE booths b
INNER JOIN partners p ON p.id = b.partner_id AND p.tenant_id = b.tenant_id
INNER JOIN events e ON e.id = b.event_id
INNER JOIN tenants t ON t.id = e.tenant_id
SET b.logo_url = p.logo_url
WHERE t.slug = 'wefundyourfuture' AND e.slug = 'virtual-education-loan-expo-india' AND b.deleted_at IS NULL;
