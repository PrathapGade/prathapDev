-- In-platform counsellor chat history (no third-party live stack).
CREATE TABLE IF NOT EXISTS room_live_messages (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  room_id BIGINT UNSIGNED NOT NULL,
  event_id BIGINT UNSIGNED NOT NULL,
  client_id CHAR(36) NOT NULL,
  display_name VARCHAR(80) NOT NULL,
  body VARCHAR(4000) NOT NULL,
  created_at DATETIME(3) NOT NULL DEFAULT CURRENT_TIMESTAMP(3),
  PRIMARY KEY (id),
  KEY idx_rlm_room_created (room_id, id),
  KEY idx_rlm_event (event_id),
  CONSTRAINT fk_rlm_room FOREIGN KEY (room_id) REFERENCES rooms (id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
