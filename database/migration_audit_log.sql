-- Migration: Add AUDIT_LOG table for full audit logging with undo/redo support
-- Usage: SOURCE database/migration_audit_log.sql;

USE campusflow;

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
