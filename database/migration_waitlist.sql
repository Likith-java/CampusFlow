CREATE TABLE IF NOT EXISTS WAITLIST (
    waitlist_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    request_type ENUM('Booking', 'Lending') NOT NULL,
    resource_id INT NULL,
    equipment_id INT NULL,
    requested_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    position INT NOT NULL,
    status ENUM('Waiting', 'Promoted', 'Expired') DEFAULT 'Waiting',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES USERS(user_id)
);
