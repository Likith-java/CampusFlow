CREATE DATABASE IF NOT EXISTS campusflow;
USE campusflow;

CREATE TABLE USERS (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    email VARCHAR(255) NOT NULL UNIQUE,
    password VARCHAR(255) NOT NULL,
    role ENUM('Admin', 'Faculty', 'Student Coordinator') NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE RESOURCES (
    resource_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type ENUM('Lab', 'Seminar Hall') NOT NULL,
    capacity INT,
    location VARCHAR(255)
);

CREATE TABLE EQUIPMENT (
    equipment_id INT AUTO_INCREMENT PRIMARY KEY,
    name VARCHAR(255) NOT NULL,
    type VARCHAR(100) NOT NULL,
    status ENUM('Available', 'Borrowed', 'Returned', 'Overdue', 'Maintenance') DEFAULT 'Available'
);

CREATE TABLE BOOKINGS (
    booking_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    resource_id INT,
    booking_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    purpose TEXT,
    status ENUM('Pending', 'Approved', 'Rejected') DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES USERS(user_id) ON DELETE CASCADE,
    FOREIGN KEY (resource_id) REFERENCES RESOURCES(resource_id) ON DELETE CASCADE
);

CREATE TABLE LENDING (
    lending_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT,
    equipment_id INT,
    lending_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    purpose TEXT,
    returned_datetime DATETIME NULL,
    status ENUM('Pending', 'Approved', 'Rejected', 'Returned', 'Overdue') DEFAULT 'Pending',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES USERS(user_id) ON DELETE CASCADE,
    FOREIGN KEY (equipment_id) REFERENCES EQUIPMENT(equipment_id) ON DELETE CASCADE
);

CREATE TABLE APPROVALS (
    approval_id INT AUTO_INCREMENT PRIMARY KEY,
    admin_id INT,
    request_type ENUM('Booking', 'Lending') NOT NULL,
    request_id INT NOT NULL,
    status ENUM('Approved', 'Rejected') NOT NULL,
    comments TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (admin_id) REFERENCES USERS(user_id) ON DELETE SET NULL
);

-- Trigger for conflict prevention on BOOKINGS (Same room + same date + overlapping times)
DELIMITER //
CREATE TRIGGER prevent_booking_conflict
BEFORE INSERT ON BOOKINGS
FOR EACH ROW
BEGIN
    DECLARE conflict_count INT;
    
    SELECT COUNT(*) INTO conflict_count
    FROM BOOKINGS
    WHERE resource_id = NEW.resource_id
      AND booking_date = NEW.booking_date
      AND status IN ('Approved', 'Pending')
      AND (
          (NEW.start_time >= start_time AND NEW.start_time < end_time) OR
          (NEW.end_time > start_time AND NEW.end_time <= end_time) OR
          (NEW.start_time <= start_time AND NEW.end_time >= end_time)
      );
      
    IF conflict_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Booking conflict: The resource is already booked or pending for the given time slot.';
    END IF;
END;
//
DELIMITER ;

-- Trigger for conflict prevention on LENDING
DELIMITER //
CREATE TRIGGER prevent_lending_conflict
BEFORE INSERT ON LENDING
FOR EACH ROW
BEGIN
    DECLARE conflict_count INT;
    
    SELECT COUNT(*) INTO conflict_count
    FROM LENDING
    WHERE equipment_id = NEW.equipment_id
      AND lending_date = NEW.lending_date
      AND status IN ('Approved', 'Pending', 'Overdue')
      AND (
          (NEW.start_time >= start_time AND NEW.start_time < end_time) OR
          (NEW.end_time > start_time AND NEW.end_time <= end_time) OR
          (NEW.start_time <= start_time AND NEW.end_time >= end_time)
      );
      
    IF conflict_count > 0 THEN
        SIGNAL SQLSTATE '45000'
        SET MESSAGE_TEXT = 'Lending conflict: The equipment is already requested or borrowed for the given time slot.';
    END IF;
END;
//
DELIMITER ;

CREATE TABLE IF NOT EXISTS AUDIT_LOG (
    audit_id INT AUTO_INCREMENT PRIMARY KEY,
    action_id VARCHAR(36) NOT NULL,
    user_id INT NOT NULL,
    username VARCHAR(255) NOT NULL,
    role VARCHAR(50) NOT NULL,
    table_name VARCHAR(100) NOT NULL,
    record_id INT NOT NULL,
    action_type ENUM('INSERT', 'UPDATE', 'DELETE', 'APPROVE', 'REJECT', 'CANCEL', 'RETURN', 'STATUS_CHANGE', 'UNDO', 'REDO') NOT NULL,
    field_name VARCHAR(100) NULL,
    old_value TEXT NULL,
    new_value TEXT NULL,
    action_timestamp TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_undone BOOLEAN DEFAULT FALSE,
    undo_action_id VARCHAR(36) NULL,
    INDEX idx_record (table_name, record_id),
    INDEX idx_timestamp (action_timestamp),
    INDEX idx_undone (is_undone)
);
