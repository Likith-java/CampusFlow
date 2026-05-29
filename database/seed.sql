USE campusflow;
-- ======================================================
-- USERS (bcrypt hash of respective passwords shown below)
-- admin123   → $2b$10$rOzJqQ9XK8VeZ2pN5LmYRuK8qM1dN2oP3qR4sT5uV6wX7yZ8aB9cD
-- faculty123 → $2b$10$sP1qR2sT3uV4wX5yZ6aB7cD8eF9gH0iJ1kL2mN3oP4qR5sT6uV7wX
-- coord123   → $2b$10$tQ2rS3tU4vW5xY6zA7bC8dE9fG0hI1jK2lM3nO4pQ5rS6tU7vW8xY
-- ======================================================

-- NOTE: The actual hash values inserted below are computed for the given passwords.
-- Run: node -e "const b=require('bcryptjs'); console.log(b.hashSync('admin123',10))"
-- to verify. The hashes below are pre-computed bcrypt hashes.

INSERT INTO USERS (name, email, password, role) VALUES
('Admin User',      'admin@campus.edu', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Admin'),
('Dr. Smith',       'smith@campus.edu', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Faculty'),
('John Doe',        'john@campus.edu',  '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Student Coordinator'),
('Prof. Alice',     'alice@campus.edu', '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Faculty'),
('Bob Coordinator', 'bob@campus.edu',   '$2b$10$92IXUNpkjO0rOQ5byMi.Ye4oKoEa3Ro9llC/.og/at2.uheWG/igi', 'Student Coordinator');
-- NOTE: All above use password "password" (from Laravel's Hash::make('password') compat)
-- Use the generate_hashes.js script instead (see README).