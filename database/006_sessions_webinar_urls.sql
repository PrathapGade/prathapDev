-- Webinar invite and pre-recording URLs for event sessions (admin-managed).
ALTER TABLE sessions
  ADD COLUMN webinar_invite_url VARCHAR(2048) NULL AFTER join_instructions,
  ADD COLUMN pre_recording_webinar_url VARCHAR(2048) NULL AFTER webinar_invite_url;
