const cron = require('node-cron');
const db = require('../config/db');
const { sendEmail } = require('../utils/notify');

function startDueReminderJob() {
    cron.schedule('0 9 * * *', async () => {
        console.log('[DueReminder] Checking equipment due within 24 hours...');
        try {
            const [dueLendings] = await db.execute(`
                SELECT l.lending_id, l.end_time, l.lending_date,
                       u.user_id, u.email, u.name,
                       e.name AS equipment_name
                FROM LENDING l
                JOIN USERS u ON l.user_id = u.user_id
                JOIN EQUIPMENT e ON l.equipment_id = e.equipment_id
                WHERE l.status = 'Approved'
                  AND CONCAT(l.lending_date, ' ', l.end_time) BETWEEN NOW() AND DATE_ADD(NOW(), INTERVAL 24 HOUR)
                  AND (
                      SELECT COUNT(*) FROM NOTIFICATION_LOGS
                      WHERE user_id = u.user_id
                        AND event_type = 'due_reminder'
                        AND DATE(sent_at) = CURDATE()
                  ) = 0
            `);

            for (const lending of dueLendings) {
                const subject = `Reminder: Return "${lending.equipment_name}" today`;
                const html = `
<!DOCTYPE html>
<html><head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#0f172a;font-family:Inter,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0f172a;padding:40px 16px;">
    <tr><td align="center">
      <table width="520" cellpadding="0" cellspacing="0" style="background:#1e293b;border-radius:16px;border:1px solid rgba(255,255,255,0.1);">
        <tr><td style="padding:32px 28px 8px;">
          <div style="font-size:20px;font-weight:800;color:#22d3ee;">Campus<span style="color:#fff;">Flow</span></div>
        </td></tr>
        <tr><td style="padding:8px 28px 24px;">
          <div style="height:3px;background:linear-gradient(90deg,#f59e0b,#ef4444);border-radius:2px;"></div>
        </td></tr>
        <tr><td style="padding:0 28px 24px;">
          <h1 style="font-size:22px;font-weight:700;color:#fff;margin:0 0 16px;">Equipment Due Reminder ⏰</h1>
          <p style="font-size:15px;color:#94a3b8;margin:0 0 16px;">Hi ${lending.name},</p>
          <p style="font-size:14px;color:#cbd5e1;margin:0 0 8px;">Please return <strong>"${lending.equipment_name}"</strong> by <strong>${lending.end_time?.substring(0,5)}</strong> today.</p>
          <p style="font-size:14px;color:#cbd5e1;margin:0 0 16px;">Return it on time to avoid penalties.</p>
          <a href="http://localhost:5173/my-requests" style="display:inline-block;padding:10px 24px;background:#22d3ee;color:#0f172a;text-decoration:none;border-radius:8px;font-weight:700;font-size:14px;">View My Requests</a>
        </td></tr>
        <tr><td style="padding:16px 28px;background:rgba(255,255,255,0.03);border-top:1px solid rgba(255,255,255,0.05);">
          <p style="font-size:12px;color:#475569;margin:0;text-align:center;">CampusFlow &mdash; Automated Reminder</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
                await sendEmail(lending.email, subject, html, lending.user_id, 'due_reminder');
                console.log(`[DueReminder] Notified ${lending.email} about "${lending.equipment_name}"`);
            }
            if (dueLendings.length === 0) {
                console.log('[DueReminder] No equipment due within 24 hours.');
            }
        } catch (err) {
            console.error('[DueReminder] Error:', err);
        }
    });
}

module.exports = { startDueReminderJob };
