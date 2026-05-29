const cron = require('node-cron');
const db = require('../config/db');

const processOverdue = async () => {
  try {
    const [overdueLendings] = await db.execute(
      `SELECT l.*, CONCAT(l.lending_date, ' ', l.end_time) AS due_datetime
       FROM LENDING l
       WHERE l.status = 'Approved'
         AND CONCAT(l.lending_date, ' ', l.end_time) < NOW()
         AND l.returned_datetime IS NULL`
    );

    for (const lending of overdueLendings) {
      const [existing] = await db.execute(
        "SELECT 1 FROM PENALTIES WHERE lending_id = ? LIMIT 1",
        [lending.lending_id]
      );
      if (existing.length > 0) continue;

      const [rows] = await db.execute(
        "SELECT DATEDIFF(NOW(), CONCAT(lending_date, ' ', end_time)) AS days_overdue FROM LENDING WHERE lending_id = ?",
        [lending.lending_id]
      );
      const days_overdue = rows[0].days_overdue;

      await db.execute(
        "UPDATE LENDING SET status = 'Overdue' WHERE lending_id = ?",
        [lending.lending_id]
      );

      await db.execute(
        "INSERT INTO PENALTIES (user_id, lending_id, days_overdue) VALUES (?, ?, ?)",
        [lending.user_id, lending.lending_id, days_overdue]
      );
    }
  } catch (err) {
    console.error('Overdue job error:', err);
  }
};

const startOverdueJob = () => {
  cron.schedule('0 0 * * *', () => {
    console.log('[Cron] Running overdue penalty check...');
    processOverdue();
  });
  console.log('[Cron] Overdue job scheduled (daily at midnight).');
};

module.exports = { startOverdueJob, processOverdue };