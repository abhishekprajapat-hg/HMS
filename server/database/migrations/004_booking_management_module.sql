USE hotel_crm;

UPDATE bookings
SET status = 'confirmed'
WHERE status = 'reserved';

UPDATE bookings
SET status = 'cancelled'
WHERE status = 'no_show';

SET @discount_exists = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'hotel_crm' AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'discount_amount'
);
SET @add_discount_sql = IF(
  @discount_exists = 0,
  'ALTER TABLE bookings ADD COLUMN discount_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00 AFTER total_amount',
  'SELECT 1'
);
PREPARE add_discount_stmt FROM @add_discount_sql;
EXECUTE add_discount_stmt;
DEALLOCATE PREPARE add_discount_stmt;

SET @tax_exists = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'hotel_crm' AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'tax_amount'
);
SET @add_tax_sql = IF(
  @tax_exists = 0,
  'ALTER TABLE bookings ADD COLUMN tax_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00 AFTER discount_amount',
  'SELECT 1'
);
PREPARE add_tax_stmt FROM @add_tax_sql;
EXECUTE add_tax_stmt;
DEALLOCATE PREPARE add_tax_stmt;

SET @final_exists = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'hotel_crm' AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'final_amount'
);
SET @add_final_sql = IF(
  @final_exists = 0,
  'ALTER TABLE bookings ADD COLUMN final_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00 AFTER tax_amount',
  'SELECT 1'
);
PREPARE add_final_stmt FROM @add_final_sql;
EXECUTE add_final_stmt;
DEALLOCATE PREPARE add_final_stmt;

SET @payment_exists = (
  SELECT COUNT(*)
  FROM information_schema.COLUMNS
  WHERE TABLE_SCHEMA = 'hotel_crm' AND TABLE_NAME = 'bookings' AND COLUMN_NAME = 'payment_status'
);
SET @add_payment_sql = IF(
  @payment_exists = 0,
  'ALTER TABLE bookings ADD COLUMN payment_status ENUM(''pending'', ''partial'', ''paid'', ''refunded'') NOT NULL DEFAULT ''pending'' AFTER final_amount',
  'SELECT 1'
);
PREPARE add_payment_stmt FROM @add_payment_sql;
EXECUTE add_payment_stmt;
DEALLOCATE PREPARE add_payment_stmt;

ALTER TABLE bookings
  MODIFY COLUMN status ENUM('pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled')
  NOT NULL DEFAULT 'pending';

UPDATE bookings
SET
  final_amount = COALESCE(total_amount, 0) - COALESCE(discount_amount, 0) + COALESCE(tax_amount, 0),
  payment_status = CASE
    WHEN COALESCE(paid_amount, 0) <= 0 THEN 'pending'
    WHEN COALESCE(paid_amount, 0) >= COALESCE(total_amount, 0) - COALESCE(discount_amount, 0) + COALESCE(tax_amount, 0)
      THEN 'paid'
    ELSE 'partial'
  END;

SET @payment_index_exists = (
  SELECT COUNT(*)
  FROM information_schema.STATISTICS
  WHERE TABLE_SCHEMA = 'hotel_crm'
    AND TABLE_NAME = 'bookings'
    AND INDEX_NAME = 'idx_bookings_payment_status'
);

SET @add_payment_index_sql = IF(
  @payment_index_exists = 0,
  'ALTER TABLE bookings ADD INDEX idx_bookings_payment_status (payment_status)',
  'SELECT 1'
);

PREPARE add_payment_index_stmt FROM @add_payment_index_sql;
EXECUTE add_payment_index_stmt;
DEALLOCATE PREPARE add_payment_index_stmt;
