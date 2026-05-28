USE hotel_crm;

UPDATE rooms
SET status = 'maintenance'
WHERE status = 'out_of_service';

ALTER TABLE rooms
  MODIFY COLUMN status ENUM('available', 'booked', 'occupied', 'cleaning', 'maintenance')
  NOT NULL DEFAULT 'available';

SET @floor_index_exists = (
  SELECT COUNT(*)
  FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = 'hotel_crm'
    AND TABLE_NAME = 'rooms'
    AND INDEX_NAME = 'idx_rooms_floor_no'
);

SET @add_floor_index_sql = IF(
  @floor_index_exists = 0,
  'ALTER TABLE rooms ADD INDEX idx_rooms_floor_no (floor_no)',
  'SELECT 1'
);

PREPARE add_floor_index_stmt FROM @add_floor_index_sql;
EXECUTE add_floor_index_stmt;
DEALLOCATE PREPARE add_floor_index_stmt;
