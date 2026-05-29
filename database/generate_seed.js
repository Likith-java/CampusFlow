/**
 * CampusFlow Seed Generator
 * Run: node generate_seed.js
 * This outputs campusflow_seed.sql with proper bcrypt password hashes.
 */
const bcrypt = require('bcryptjs');
const fs = require('fs');
const path = require('path');

async function generateSeed() {
    const users = [
        { name: 'Admin User', email: 'admin@campus.edu', password: 'admin123', role: 'Admin' },
        { name: 'Dr. Smith', email: 'smith@campus.edu', password: 'faculty123', role: 'Faculty' },
        { name: 'John Doe', email: 'john@campus.edu', password: 'coord123', role: 'Student Coordinator' },
        { name: 'Prof. Alice', email: 'alice@campus.edu', password: 'faculty123', role: 'Faculty' },
        { name: 'Bob Coordinator', email: 'bob@campus.edu', password: 'coord123', role: 'Student Coordinator' },
    ];

    console.log('Generating bcrypt hashes...');
    const hashed = await Promise.all(users.map(async u => ({
        ...u,
        hash: await bcrypt.hash(u.password, 10)
    })));

    const userRows = hashed.map(u =>
        `INSERT INTO USERS (name, email, password, role) VALUES ('${u.name}', '${u.email}', '${u.hash}', '${u.role}');`
    ).join('\n');

    const sql = `-- CampusFlow Complete Seed Data (auto-generated with bcrypt hashes)
-- Run AFTER executing schema.sql
USE campusflow;

-- ==========================================
-- USERS
-- ==========================================
${userRows}

-- ==========================================
-- RESOURCES
-- ==========================================
INSERT INTO RESOURCES (name, type, capacity, location) VALUES
('Computer Lab 1', 'Lab', 30, 'Building A, 1st Floor'),
('Computer Lab 2', 'Lab', 25, 'Building A, 2nd Floor'),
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
-- SAMPLE BOOKINGS
-- ==========================================
INSERT INTO BOOKINGS (user_id, resource_id, booking_date, start_time, end_time, purpose, status) VALUES
(2, 3, DATE_ADD(CURDATE(), INTERVAL 2 DAY), '09:00:00', '12:00:00', 'Guest Lecture on AI', 'Approved'),
(3, 1, DATE_ADD(CURDATE(), INTERVAL 3 DAY), '14:00:00', '16:00:00', 'Coding Workshop', 'Pending'),
(4, 4, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '10:00:00', '13:00:00', 'Annual Department Meet', 'Pending'),
(2, 2, DATE_SUB(CURDATE(), INTERVAL 3 DAY), '09:00:00', '11:00:00', 'Lab Orientation Session', 'Approved');

-- ==========================================
-- SAMPLE LENDING
-- ==========================================
INSERT INTO LENDING (user_id, equipment_id, lending_date, start_time, end_time, purpose, status) VALUES
(3, 1, DATE_ADD(CURDATE(), INTERVAL 3 DAY), '13:00:00', '17:00:00', 'Workshop Presentation', 'Pending'),
(4, 2, DATE_ADD(CURDATE(), INTERVAL 1 DAY), '10:00:00', '14:00:00', 'Conference Demonstration', 'Pending');

-- ==========================================
-- APPROVALS (for pre-approved bookings)
-- ==========================================
INSERT INTO APPROVALS (admin_id, request_type, request_id, status, comments) VALUES
(1, 'Booking', 1, 'Approved', 'Approved for guest lecture.'),
(1, 'Booking', 4, 'Approved', 'Lab orientation approved.');
`;

    const outPath = path.join(__dirname, 'campusflow_seed.sql');
    fs.writeFileSync(outPath, sql);
    console.log('Seed SQL written to: campusflow_seed.sql');
    console.log('');
    console.log('Demo Credentials:');
    hashed.forEach(u => console.log('  ' + u.role.padEnd(22) + ' | ' + u.email.padEnd(25) + ' | ' + u.password));
}

generateSeed().catch(console.error);
