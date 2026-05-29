CREATE TABLE IF NOT EXISTS PENALTIES (
    penalty_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    lending_id INT NOT NULL,
    days_overdue INT NOT NULL,
    penalty_points INT DEFAULT 1,
    status ENUM('Active', 'Paid', 'Waived') DEFAULT 'Active',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES USERS(user_id),
    FOREIGN KEY (lending_id) REFERENCES LENDING(lending_id)
);