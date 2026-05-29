-- Conflict Query Example

-- To check if a specific time slot overlaps with existing bookings:
-- For example: Want to book resource_id = 1 on '2026-05-21' from '15:00:00' to '17:00:00'

SELECT * 
FROM BOOKINGS 
WHERE resource_id = 1 
  AND booking_date = '2026-05-21' 
  AND status IN ('Approved', 'Pending') 
  AND (
      ('15:00:00' >= start_time AND '15:00:00' < end_time) OR
      ('17:00:00' > start_time AND '17:00:00' <= end_time) OR
      ('15:00:00' <= start_time AND '17:00:00' >= end_time)
  );

-- If the query returns any rows, it means there is a conflict. The trigger in schema.sql automates this check on insert.