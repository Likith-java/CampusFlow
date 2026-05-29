-- ============================================================
-- CampusFlow Complete Seed Data
-- Run AFTER schema.sql: mysql -u root -p campusflow < campusflow_seed.sql
-- ============================================================
USE campusflow;
-- ==========================================
-- USERS (bcrypt hashed passwords)
-- admin@campus.edu    / admin123
-- smith@campus.edu    / faculty123
-- john@campus.edu     / coord123
-- alice@campus.edu    / faculty123
-- bob@campus.edu      / coord123
-- ==========================================
INSERT INTO USERS (name, email, password, role) VALUES
('Admin User',      'admin@campus.edu', '$2b$10$ZPTi50CEglQlIEtIhd.bTukXNvWjk6pkErqpBXd1jlxekXDM.FKfu', 'Admin'),
('Dr. Smith',       'smith@campus.edu', '$2b$10$bjbVV0VzdZyFInnU0odSJuqsStFo3QOXbPao2J1p3r8GQvcTpCLKW', 'Faculty'),
('John Doe',        'john@campus.edu',  '$2b$10$7J1RnFelYLMskALbQz2jMeaf/9Hp4Jl8U3S0MFT0sQDF0hIV61Lrq', 'Student Coordinator'),
('Prof. Alice',     'alice@campus.edu', '$2b$10$/rWJYOKMLbHgA8Pc/rSAIOMEhf7PhASOFUmZ6cupjY7UE8EzUB9j.', 'Faculty'),
('Bob Coordinator', 'bob@campus.edu',   '$2b$10$PtCB2NeHNYQazmfNXG94IuM0yeUzB9eiiBcNHRS0l3NtpZzzpc9t6', 'Student Coordinator'),
('Admin CampusFlow','admin@campusflow.com', '$2a$10$JcTHmHXy.T0hrltebmVlEei3FKFylX1bgs9d/DVb0eQ2vip3BBC8m', 'Admin');

-- ==========================================
-- RESOURCES
-- ==========================================
INSERT INTO RESOURCES (name, type, capacity, location) VALUES
('Computer Lab 1', 'Lab',          30,  'Building A, 1st Floor'),
('Computer Lab 2', 'Lab',          25,  'Building A, 2nd Floor'),
('Seminar Hall A', 'Seminar Hall', 100, 'Main Building, Ground Floor'),
('Seminar Hall B', 'Seminar Hall', 150, 'Main Building, 1st Floor');

-- ==========================================
-- EQUIPMENT
-- ==========================================
INSERT INTO EQUIPMENT (name, type, status) VALUES
('Epson EX9220 Projector', 'Projector',  'Available'),
('Dell Latitude Laptop',   'Laptop',     'Available'),
('Sony A7III Camera',      'Camera',     'Available'),
('Rode Wireless GO II',    'Microphone', 'Available'),
('MacBook Pro 14',         'Laptop',     'Available'),
('JBL EON615 Speaker',     'Speaker',    'Maintenance');

-- ==========================================
-- SAMPLE BOOKINGS (relative dates)
-- ==========================================
INSERT INTO BOOKINGS (user_id, resource_id, booking_date, start_time, end_time, purpose, status) VALUES
(2, 3, DATE_ADD(CURDATE(), INTERVAL 2 DAY), '09:00:00', '12:00:00', 'Guest Lecture on AI',      'Approved'),
(3, 1, DATE_ADD(CURDATE(), INTERVAL 3 DAY), '14:00:00', '16:00:00', 'Coding Workshop',          'Pending'),
(4, 4, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '10:00:00', '13:00:00', 'Annual Department Meet',   'Pending'),
(2, 2, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '09:00:00', '11:00:00', 'Lab Orientation Session',  'Approved');

-- ==========================================
-- SAMPLE LENDING
-- ==========================================
INSERT INTO LENDING (user_id, equipment_id, lending_date, start_time, end_time, purpose, status) VALUES
(3, 1, DATE_ADD(CURDATE(), INTERVAL 3 DAY), '13:00:00', '17:00:00', 'Workshop Presentation',    'Pending'),
(4, 2, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '10:00:00', '14:00:00', 'Conference Demonstration', 'Pending');

-- ==========================================
-- APPROVALS (for pre-seeded approved bookings)
-- ==========================================
INSERT INTO APPROVALS (admin_id, request_type, request_id, status, comments) VALUES
(1, 'Booking', 1, 'Approved', 'Approved for guest lecture.'),
(1, 'Booking', 4, 'Approved', 'Lab orientation approved.');
