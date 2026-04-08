-- One-time upgrade for databases created before `config_json` existed on `sessions`.
-- Safe to run once; fails harmlessly if the column already exists (then ignore the error).

ALTER TABLE sessions
  ADD COLUMN config_json JSON NULL AFTER sort_order;
