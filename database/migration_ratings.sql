USE campusflow;

CREATE TABLE IF NOT EXISTS RATINGS (
    rating_id INT AUTO_INCREMENT PRIMARY KEY,
    user_id INT NOT NULL,
    resource_id INT NULL,
    equipment_id INT NULL,
    rating TINYINT NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
    FOREIGN KEY (user_id) REFERENCES USERS(user_id) ON DELETE CASCADE,
    FOREIGN KEY (resource_id) REFERENCES RESOURCES(resource_id) ON DELETE CASCADE,
    FOREIGN KEY (equipment_id) REFERENCES EQUIPMENT(equipment_id) ON DELETE CASCADE,
    CONSTRAINT chk_one_type CHECK (
        (resource_id IS NOT NULL AND equipment_id IS NULL) OR
        (resource_id IS NULL AND equipment_id IS NOT NULL)
    ),
    UNIQUE KEY unique_user_resource (user_id, resource_id),
    UNIQUE KEY unique_user_equipment (user_id, equipment_id)
);
