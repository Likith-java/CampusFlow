-- Recurring Bookings migration
ALTER TABLE BOOKINGS
  ADD COLUMN recurring_group_id VARCHAR(36) NULL,
  ADD COLUMN recurrence_rule TEXT NULL;
