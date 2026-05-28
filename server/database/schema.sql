-- Hotel Management CRM schema (MySQL 8+)
-- Includes table creation + seed data

CREATE DATABASE IF NOT EXISTS hotel_crm
  CHARACTER SET utf8mb4
  COLLATE utf8mb4_unicode_ci;

USE hotel_crm;

CREATE TABLE IF NOT EXISTS roles (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(50) NOT NULL,
  description VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_roles_name (name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS users (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  role_id BIGINT UNSIGNED NOT NULL,
  full_name VARCHAR(120) NOT NULL,
  email VARCHAR(150) NOT NULL,
  phone VARCHAR(30) NULL,
  password_hash VARCHAR(255) NOT NULL,
  status ENUM('active', 'inactive', 'suspended') NOT NULL DEFAULT 'active',
  last_login_at DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_users_email (email),
  UNIQUE KEY uq_users_phone (phone),
  KEY idx_users_role_id (role_id),
  KEY idx_users_status (status),
  CONSTRAINT fk_users_role
    FOREIGN KEY (role_id) REFERENCES roles (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS guests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  first_name VARCHAR(100) NOT NULL,
  last_name VARCHAR(100) NOT NULL,
  email VARCHAR(150) NULL,
  phone VARCHAR(30) NULL,
  date_of_birth DATE NULL,
  gender ENUM('male', 'female', 'other', 'prefer_not_to_say') NULL,
  nationality VARCHAR(80) NULL,
  id_document_type VARCHAR(50) NULL,
  id_document_number VARCHAR(80) NULL,
  address_line1 VARCHAR(255) NULL,
  address_line2 VARCHAR(255) NULL,
  city VARCHAR(100) NULL,
  state VARCHAR(100) NULL,
  country VARCHAR(100) NULL,
  postal_code VARCHAR(20) NULL,
  status ENUM('active', 'inactive', 'blacklisted') NOT NULL DEFAULT 'active',
  is_vip TINYINT(1) NOT NULL DEFAULT 0,
  vip_since DATETIME NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_guests_email (email),
  UNIQUE KEY uq_guests_phone (phone),
  UNIQUE KEY uq_guests_id_document_number (id_document_number),
  KEY idx_guests_status (status),
  KEY idx_guests_is_vip (is_vip)
) ENGINE=InnoDB;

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

CREATE TABLE IF NOT EXISTS room_types (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  name VARCHAR(80) NOT NULL,
  description VARCHAR(255) NULL,
  base_price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  max_occupancy TINYINT UNSIGNED NOT NULL DEFAULT 2,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_room_types_name (name)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS rooms (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  room_type_id BIGINT UNSIGNED NOT NULL,
  room_number VARCHAR(20) NOT NULL,
  floor_no SMALLINT NULL,
  capacity TINYINT UNSIGNED NOT NULL DEFAULT 2,
  status ENUM('available', 'booked', 'occupied', 'cleaning', 'maintenance') NOT NULL DEFAULT 'available',
  notes VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_rooms_room_number (room_number),
  KEY idx_rooms_room_type_id (room_type_id),
  KEY idx_rooms_floor_no (floor_no),
  KEY idx_rooms_status (status),
  CONSTRAINT fk_rooms_room_type
    FOREIGN KEY (room_type_id) REFERENCES room_types (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS bookings (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  booking_code VARCHAR(32) NOT NULL,
  guest_id BIGINT UNSIGNED NOT NULL,
  room_id BIGINT UNSIGNED NOT NULL,
  check_in_date DATE NOT NULL,
  check_out_date DATE NOT NULL,
  check_in_at DATETIME NULL,
  check_out_at DATETIME NULL,
  adults TINYINT UNSIGNED NOT NULL DEFAULT 1,
  children TINYINT UNSIGNED NOT NULL DEFAULT 0,
  status ENUM('pending', 'confirmed', 'checked_in', 'checked_out', 'cancelled') NOT NULL DEFAULT 'pending',
  booking_source ENUM('walk_in', 'website', 'ota', 'phone', 'corporate') NOT NULL DEFAULT 'walk_in',
  total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  discount_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  tax_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  final_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  payment_status ENUM('pending', 'partial', 'paid', 'refunded') NOT NULL DEFAULT 'pending',
  paid_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  special_requests TEXT NULL,
  created_by_user_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_bookings_booking_code (booking_code),
  KEY idx_bookings_dates (check_in_date, check_out_date),
  KEY idx_bookings_room_id (room_id),
  KEY idx_bookings_guest_id (guest_id),
  KEY idx_bookings_status (status),
  KEY idx_bookings_payment_status (payment_status),
  KEY idx_bookings_created_by (created_by_user_id),
  CONSTRAINT fk_bookings_guest
    FOREIGN KEY (guest_id) REFERENCES guests (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_bookings_room
    FOREIGN KEY (room_id) REFERENCES rooms (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_bookings_created_by
    FOREIGN KEY (created_by_user_id) REFERENCES users (id)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
  CONSTRAINT chk_booking_dates CHECK (check_out_date > check_in_date)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS payments (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  booking_id BIGINT UNSIGNED NOT NULL,
  guest_id BIGINT UNSIGNED NULL,
  amount DECIMAL(12, 2) NOT NULL,
  payment_method ENUM('cash', 'card', 'upi', 'bank_transfer', 'wallet', 'other') NOT NULL,
  payment_date DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  transaction_reference VARCHAR(100) NULL,
  status ENUM('pending', 'paid', 'failed', 'refunded', 'partially_refunded') NOT NULL DEFAULT 'paid',
  processed_by_user_id BIGINT UNSIGNED NULL,
  notes VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_payments_transaction_reference (transaction_reference),
  KEY idx_payments_booking_id (booking_id),
  KEY idx_payments_guest_id (guest_id),
  KEY idx_payments_status (status),
  KEY idx_payments_payment_date (payment_date),
  CONSTRAINT fk_payments_booking
    FOREIGN KEY (booking_id) REFERENCES bookings (id)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT fk_payments_guest
    FOREIGN KEY (guest_id) REFERENCES guests (id)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
  CONSTRAINT fk_payments_processed_by
    FOREIGN KEY (processed_by_user_id) REFERENCES users (id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS invoices (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  invoice_number VARCHAR(40) NOT NULL,
  booking_id BIGINT UNSIGNED NOT NULL,
  guest_id BIGINT UNSIGNED NOT NULL,
  issued_date DATE NOT NULL,
  due_date DATE NOT NULL,
  subtotal DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  tax_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  discount_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  total_amount DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  balance_due DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  status ENUM('draft', 'issued', 'paid', 'overdue', 'cancelled') NOT NULL DEFAULT 'issued',
  notes VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_invoices_invoice_number (invoice_number),
  KEY idx_invoices_booking_id (booking_id),
  KEY idx_invoices_guest_id (guest_id),
  KEY idx_invoices_status (status),
  KEY idx_invoices_due_date (due_date),
  CONSTRAINT fk_invoices_booking
    FOREIGN KEY (booking_id) REFERENCES bookings (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_invoices_guest
    FOREIGN KEY (guest_id) REFERENCES guests (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS services (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_code VARCHAR(30) NOT NULL,
  name VARCHAR(120) NOT NULL,
  description VARCHAR(255) NULL,
  base_price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  status ENUM('active', 'inactive') NOT NULL DEFAULT 'active',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_services_service_code (service_code),
  UNIQUE KEY uq_services_name (name),
  KEY idx_services_status (status)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS service_orders (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  service_order_number VARCHAR(40) NOT NULL,
  booking_id BIGINT UNSIGNED NOT NULL,
  guest_id BIGINT UNSIGNED NOT NULL,
  service_id BIGINT UNSIGNED NOT NULL,
  quantity INT UNSIGNED NOT NULL DEFAULT 1,
  unit_price DECIMAL(10, 2) NOT NULL DEFAULT 0.00,
  total_price DECIMAL(12, 2) NOT NULL DEFAULT 0.00,
  status ENUM('requested', 'in_progress', 'completed', 'cancelled') NOT NULL DEFAULT 'requested',
  requested_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  fulfilled_at DATETIME NULL,
  assigned_to_user_id BIGINT UNSIGNED NULL,
  notes VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  UNIQUE KEY uq_service_orders_number (service_order_number),
  KEY idx_service_orders_booking_id (booking_id),
  KEY idx_service_orders_guest_id (guest_id),
  KEY idx_service_orders_service_id (service_id),
  KEY idx_service_orders_status (status),
  KEY idx_service_orders_requested_at (requested_at),
  CONSTRAINT fk_service_orders_booking
    FOREIGN KEY (booking_id) REFERENCES bookings (id)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT fk_service_orders_guest
    FOREIGN KEY (guest_id) REFERENCES guests (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_service_orders_service
    FOREIGN KEY (service_id) REFERENCES services (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_service_orders_assigned_to
    FOREIGN KEY (assigned_to_user_id) REFERENCES users (id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS housekeeping_tasks (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  room_id BIGINT UNSIGNED NOT NULL,
  booking_id BIGINT UNSIGNED NULL,
  task_type ENUM('cleaning', 'laundry', 'turndown', 'inspection', 'deep_cleaning') NOT NULL DEFAULT 'cleaning',
  priority ENUM('low', 'medium', 'high', 'urgent') NOT NULL DEFAULT 'medium',
  status ENUM('pending', 'in_progress', 'completed', 'cancelled') NOT NULL DEFAULT 'pending',
  scheduled_for DATETIME NULL,
  completed_at DATETIME NULL,
  assigned_to_user_id BIGINT UNSIGNED NULL,
  notes VARCHAR(255) NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_housekeeping_room_id (room_id),
  KEY idx_housekeeping_booking_id (booking_id),
  KEY idx_housekeeping_status (status),
  KEY idx_housekeeping_scheduled_for (scheduled_for),
  CONSTRAINT fk_housekeeping_room
    FOREIGN KEY (room_id) REFERENCES rooms (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_housekeeping_booking
    FOREIGN KEY (booking_id) REFERENCES bookings (id)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
  CONSTRAINT fk_housekeeping_assigned_to
    FOREIGN KEY (assigned_to_user_id) REFERENCES users (id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS maintenance_requests (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  room_id BIGINT UNSIGNED NOT NULL,
  reported_by_user_id BIGINT UNSIGNED NULL,
  issue_category ENUM('electrical', 'plumbing', 'hvac', 'furniture', 'appliance', 'other') NOT NULL DEFAULT 'other',
  description TEXT NOT NULL,
  priority ENUM('low', 'medium', 'high', 'critical') NOT NULL DEFAULT 'medium',
  status ENUM('open', 'in_progress', 'resolved', 'closed') NOT NULL DEFAULT 'open',
  reported_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at DATETIME NULL,
  assigned_to_user_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_maintenance_room_id (room_id),
  KEY idx_maintenance_status (status),
  KEY idx_maintenance_priority (priority),
  KEY idx_maintenance_reported_at (reported_at),
  CONSTRAINT fk_maintenance_room
    FOREIGN KEY (room_id) REFERENCES rooms (id)
    ON UPDATE CASCADE
    ON DELETE RESTRICT,
  CONSTRAINT fk_maintenance_reported_by
    FOREIGN KEY (reported_by_user_id) REFERENCES users (id)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
  CONSTRAINT fk_maintenance_assigned_to
    FOREIGN KEY (assigned_to_user_id) REFERENCES users (id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS feedback (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  booking_id BIGINT UNSIGNED NULL,
  guest_id BIGINT UNSIGNED NULL,
  rating TINYINT UNSIGNED NOT NULL,
  comments TEXT NULL,
  sentiment ENUM('positive', 'neutral', 'negative') NULL,
  status ENUM('new', 'reviewed', 'resolved') NOT NULL DEFAULT 'new',
  submitted_at DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_feedback_booking_id (booking_id),
  KEY idx_feedback_guest_id (guest_id),
  KEY idx_feedback_status (status),
  KEY idx_feedback_rating (rating),
  CONSTRAINT fk_feedback_booking
    FOREIGN KEY (booking_id) REFERENCES bookings (id)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
  CONSTRAINT fk_feedback_guest
    FOREIGN KEY (guest_id) REFERENCES guests (id)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
  CONSTRAINT chk_feedback_rating CHECK (rating BETWEEN 1 AND 5)
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS loyalty_points (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  guest_id BIGINT UNSIGNED NOT NULL,
  booking_id BIGINT UNSIGNED NULL,
  points_delta INT NOT NULL,
  points_balance_after INT NOT NULL,
  reason VARCHAR(255) NULL,
  transaction_type ENUM('earn', 'redeem', 'adjustment', 'expire') NOT NULL DEFAULT 'earn',
  status ENUM('posted', 'pending', 'reversed') NOT NULL DEFAULT 'posted',
  created_by_user_id BIGINT UNSIGNED NULL,
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_loyalty_guest_id (guest_id),
  KEY idx_loyalty_booking_id (booking_id),
  KEY idx_loyalty_status (status),
  KEY idx_loyalty_transaction_type (transaction_type),
  CONSTRAINT fk_loyalty_guest
    FOREIGN KEY (guest_id) REFERENCES guests (id)
    ON UPDATE CASCADE
    ON DELETE CASCADE,
  CONSTRAINT fk_loyalty_booking
    FOREIGN KEY (booking_id) REFERENCES bookings (id)
    ON UPDATE CASCADE
    ON DELETE SET NULL,
  CONSTRAINT fk_loyalty_created_by
    FOREIGN KEY (created_by_user_id) REFERENCES users (id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB;

CREATE TABLE IF NOT EXISTS audit_logs (
  id BIGINT UNSIGNED NOT NULL AUTO_INCREMENT,
  user_id BIGINT UNSIGNED NULL,
  action VARCHAR(100) NOT NULL,
  entity_type VARCHAR(80) NOT NULL,
  entity_id BIGINT UNSIGNED NULL,
  description TEXT NULL,
  ip_address VARCHAR(45) NULL,
  user_agent VARCHAR(255) NULL,
  metadata JSON NULL,
  status ENUM('success', 'failure') NOT NULL DEFAULT 'success',
  created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (id),
  KEY idx_audit_logs_user_id (user_id),
  KEY idx_audit_logs_status (status),
  KEY idx_audit_logs_entity (entity_type, entity_id),
  KEY idx_audit_logs_created_at (created_at),
  CONSTRAINT fk_audit_logs_user
    FOREIGN KEY (user_id) REFERENCES users (id)
    ON UPDATE CASCADE
    ON DELETE SET NULL
) ENGINE=InnoDB;

-- ---------------------------------------------------------------------------
-- Seed data
-- ---------------------------------------------------------------------------

INSERT INTO roles (id, name, description)
VALUES
  (1, 'admin', 'System administrator with full access'),
  (2, 'manager', 'Hotel operations manager'),
  (3, 'receptionist', 'Front desk and reservation operations'),
  (4, 'housekeeping', 'Housekeeping staff'),
  (5, 'customer', 'Hotel customer')
ON DUPLICATE KEY UPDATE
  name = VALUES(name),
  description = VALUES(description),
  updated_at = CURRENT_TIMESTAMP;

INSERT INTO users (id, role_id, full_name, email, phone, password_hash, status)
VALUES
  (
    1,
    1,
    'System Admin',
    'admin@hotelcrm.local',
    '+910000000001',
    '$2b$10$XSVSypqNeA/DdXhE33Vk7ujDSXACWwWDjgUQQTiy5hyeF4KXiJJQ2',
    'active'
  )
ON DUPLICATE KEY UPDATE
  role_id = VALUES(role_id),
  full_name = VALUES(full_name),
  phone = VALUES(phone),
  password_hash = VALUES(password_hash),
  status = VALUES(status),
  updated_at = CURRENT_TIMESTAMP;

INSERT INTO room_types (id, name, description, base_price, max_occupancy)
VALUES
  (1, 'Standard', 'Comfort room with basic amenities', 3500.00, 2),
  (2, 'Deluxe', 'Upgraded room with city view and premium bedding', 5500.00, 3),
  (3, 'Suite', 'Spacious suite with living area and executive facilities', 9500.00, 4)
ON DUPLICATE KEY UPDATE
  description = VALUES(description),
  base_price = VALUES(base_price),
  max_occupancy = VALUES(max_occupancy),
  updated_at = CURRENT_TIMESTAMP;

INSERT INTO rooms (room_type_id, room_number, floor_no, capacity, status, notes)
VALUES
  (1, '101', 1, 2, 'available', 'Standard room near lobby'),
  (1, '102', 1, 2, 'available', NULL),
  (2, '201', 2, 3, 'available', 'Deluxe with city view'),
  (2, '202', 2, 3, 'cleaning', 'Under housekeeping turnaround'),
  (3, '301', 3, 4, 'maintenance', 'AC maintenance in progress'),
  (3, '302', 3, 4, 'available', 'Suite with balcony')
ON DUPLICATE KEY UPDATE
  room_type_id = VALUES(room_type_id),
  floor_no = VALUES(floor_no),
  capacity = VALUES(capacity),
  status = VALUES(status),
  notes = VALUES(notes),
  updated_at = CURRENT_TIMESTAMP;

INSERT INTO services (id, service_code, name, description, base_price, status)
VALUES
  (1, 'SRV_BF', 'Breakfast Buffet', 'Daily breakfast buffet per guest', 750.00, 'active'),
  (2, 'SRV_LAUNDRY', 'Laundry Service', 'Per item laundry and ironing', 120.00, 'active'),
  (3, 'SRV_AIRPORT', 'Airport Transfer', 'One-way airport pickup/drop', 1800.00, 'active'),
  (4, 'SRV_SPA', 'Spa Session', '60-minute wellness spa session', 2500.00, 'active')
ON DUPLICATE KEY UPDATE
  description = VALUES(description),
  base_price = VALUES(base_price),
  status = VALUES(status),
  updated_at = CURRENT_TIMESTAMP;
