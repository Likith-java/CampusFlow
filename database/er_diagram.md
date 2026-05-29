```mermaid
erDiagram
    USERS {
        int user_id PK
        string name
        string email
        string password
        string role "Admin, Faculty, Student Coordinator"
        datetime created_at
    }
    
    RESOURCES {
        int resource_id PK
        string name
        string type "Lab, Seminar Hall"
        int capacity
        string location
    }
    
    EQUIPMENT {
        int equipment_id PK
        string name
        string type "Projector, Laptop, etc."
        string status "Available, Borrowed, Returned, Overdue, Maintenance"
    }
    
    BOOKINGS {
        int booking_id PK
        int user_id FK
        int resource_id FK
        date booking_date
        time start_time
        time end_time
        string purpose
        string status "Pending, Approved, Rejected"
        datetime created_at
    }
    
    LENDING {
        int lending_id PK
        int user_id FK
        int equipment_id FK
        date lending_date
        time start_time
        time end_time
        string purpose
        string status "Pending, Approved, Rejected, Returned, Overdue"
        datetime created_at
    }
    
    APPROVALS {
        int approval_id PK
        int admin_id FK
        string request_type "booking or lending"
        int request_id FK
        string status "Approved, Rejected"
        string comments
        datetime created_at
    }

    USERS ||--o{ BOOKINGS : makes
    RESOURCES ||--o{ BOOKINGS : receives
    USERS ||--o{ LENDING : requests
    EQUIPMENT ||--o{ LENDING : included_in
    USERS ||--o{ APPROVALS : processes "Admin"
    BOOKINGS ||--o| APPROVALS : receives
    LENDING ||--o| APPROVALS : receives
```
