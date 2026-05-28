USE hotel_crm;

SET @is_vip_exists = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'hotel_crm' AND TABLE_NAME = 'guests' AND COLUMN_NAME = 'is_vip'
);
SET @add_is_vip_sql = IF(
  @is_vip_exists = 0,
  'ALTER TABLE guests ADD COLUMN is_vip TINYINT(1) NOT NULL DEFAULT 0 AFTER status',
  'SELECT 1'
);
PREPARE add_is_vip_stmt FROM @add_is_vip_sql;
EXECUTE add_is_vip_stmt;
DEALLOCATE PREPARE add_is_vip_stmt;

SET @vip_since_exists = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'hotel_crm' AND TABLE_NAME = 'guests' AND COLUMN_NAME = 'vip_since'
);
SET @add_vip_since_sql = IF(
  @vip_since_exists = 0,
  'ALTER TABLE guests ADD COLUMN vip_since DATETIME NULL AFTER is_vip',
  'SELECT 1'
);
PREPARE add_vip_since_stmt FROM @add_vip_since_sql;
EXECUTE add_vip_since_stmt;
DEALLOCATE PREPARE add_vip_since_stmt;

CREATE TABLE IF NOT EXISTS guest_preferences (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  guest_id BIGINT UNSIGNED NOT NULL,
  preference_key VARCHAR(120) NOT NULL,
  preference_value TEXT NOT NULL,
  created_by_user_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_guest_preferences_key (guest_id, preference_key),
  KEY idx_guest_preferences_guest_id (guest_id),
  KEY idx_guest_preferences_created_by (created_by_user_id),
  CONSTRAINT fk_guest_preferences_guest
    FOREIGN KEY (guest_id) REFERENCES guests (id)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT fk_guest_preferences_created_by
    FOREIGN KEY (created_by_user_id) REFERENCES users (id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS guest_notes (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  guest_id BIGINT UNSIGNED NOT NULL,
  staff_user_id BIGINT UNSIGNED NULL,
  note TEXT NOT NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_guest_notes_guest_id (guest_id),
  KEY idx_guest_notes_staff_user_id (staff_user_id),
  CONSTRAINT fk_guest_notes_guest
    FOREIGN KEY (guest_id) REFERENCES guests (id)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT fk_guest_notes_staff_user
    FOREIGN KEY (staff_user_id) REFERENCES users (id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB;
