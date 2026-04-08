-- In-platform live only: drop legacy Hangouts/Meet/Zoom-style URLs and normalize join mode.
-- Run after 001/002: mysql ... virtual_event < database/003_platform_live.sql

UPDATE booths
SET
  join_type = 'PLATFORM_LIVE',
  join_link = NULL,
  backup_join_link = NULL
WHERE join_type IN ('GOOGLE_MEET', 'EXTERNAL_LINK');

UPDATE rooms
SET
  join_type = 'PLATFORM_LIVE',
  join_link = NULL,
  backup_join_link = NULL
WHERE join_type IN ('GOOGLE_MEET', 'EXTERNAL_LINK');

UPDATE sessions
SET
  join_type = 'PLATFORM_LIVE',
  join_link = NULL,
  backup_join_link = NULL
WHERE join_type IN ('GOOGLE_MEET', 'EXTERNAL_LINK');

ALTER TABLE booths MODIFY COLUMN join_type VARCHAR(32) NOT NULL DEFAULT 'PLATFORM_LIVE';
ALTER TABLE rooms MODIFY COLUMN join_type VARCHAR(32) NOT NULL DEFAULT 'PLATFORM_LIVE';
ALTER TABLE sessions MODIFY COLUMN join_type VARCHAR(32) NOT NULL DEFAULT 'PLATFORM_LIVE';
