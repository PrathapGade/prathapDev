-- Who sent each line: visitor vs counsellor (staff). Run after 006_room_live_chat.sql.
ALTER TABLE room_live_messages
  ADD COLUMN sender_role VARCHAR(24) NOT NULL DEFAULT 'VISITOR' AFTER display_name;
