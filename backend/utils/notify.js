const transporter = require('../config/email');
const db = require('../config/db');

function buildEmailHtml(title, greeting, bodyLines, footer = '') {
    return `
<!DOCTYPE html>
<html>
<head><meta charset="utf-8"></head>
<body style="margin:0;padding:0;background:#0f172a;font-family:Inter,system-ui,sans-serif;">
  <table width="100%" cellpadding="0" cellspacing="0" style="background:#0f172a;padding:40px 16px;">
    <tr><td align="center">
      <table width="520" cellpadding="0" cellspacing="0" style="background:#1e293b;border-radius:16px;border:1px solid rgba(255,255,255,0.1);overflow:hidden;">
        <tr><td style="padding:32px 28px 8px;">
          <div style="font-size:20px;font-weight:800;color:#22d3ee;letter-spacing:-0.5px;">Campus<span style="color:#fff;">Flow</span></div>
        </td></tr>
        <tr><td style="padding:8px 28px 24px;">
          <div style="height:3px;background:linear-gradient(90deg,#22d3ee,#3b82f6);border-radius:2px;"></div>
        </td></tr>
        <tr><td style="padding:0 28px 24px;">
          <h1 style="font-size:22px;font-weight:700;color:#fff;margin:0 0 16px;">${title}</h1>
          <p style="font-size:15px;color:#94a3b8;margin:0 0 16px;line-height:1.6;">${greeting}</p>
          ${bodyLines.map(line => `<p style="font-size:14px;color:#cbd5e1;margin:0 0 8px;line-height:1.5;">${line}</p>`).join('')}
          ${footer ? `<p style="font-size:13px;color:#64748b;margin:24px 0 0;line-height:1.5;">${footer}</p>` : ''}
        </td></tr>
        <tr><td style="padding:16px 28px;background:rgba(255,255,255,0.03);border-top:1px solid rgba(255,255,255,0.05);">
          <p style="font-size:12px;color:#475569;margin:0;text-align:center;">CampusFlow &mdash; Campus Resource Management System</p>
        </td></tr>
      </table>
    </td></tr>
  </table>
</body>
</html>`;
}

async function sendEmail(to, subject, htmlContent, userId, eventType) {
    try {
        const info = await transporter.sendMail({
            from: `"CampusFlow" <${process.env.SMTP_USER}>`,
            to,
            subject,
            html: htmlContent,
        });
        await db.execute(
            `INSERT INTO NOTIFICATION_LOGS (user_id, type, event_type, subject, message, status)
             VALUES (?, 'email', ?, ?, ?, 'sent')`,
            [userId, eventType, subject, htmlContent]
        );
        return true;
    } catch (error) {
        console.error('Email send failed:', error);
        try {
            await db.execute(
                `INSERT INTO NOTIFICATION_LOGS (user_id, type, event_type, subject, message, status)
                 VALUES (?, 'email', ?, ?, ?, 'failed')`,
                [userId, eventType, subject, htmlContent]
            );
        } catch (logErr) {
            console.error('Failed to log notification:', logErr);
        }
        return false;
    }
}

async function shouldNotify(userId) {
    try {
        const [rows] = await db.execute(
            'SELECT email_notifications FROM USER_NOTIFICATION_PREFERENCES WHERE user_id = ?',
            [userId]
        );
        return rows.length === 0 || rows[0].email_notifications;
    } catch {
        return true;
    }
}

async function notifyApproval(userId, requestType, requestId, adminComments = '') {
    if (!(await shouldNotify(userId))) return;
    try {
        const [user] = await db.execute('SELECT email, name FROM USERS WHERE user_id = ?', [userId]);
        if (!user.length) return;
        const subject = `Approved: Your ${requestType} request #${requestId}`;
        const label = requestType === 'Booking' ? 'booking' : 'lending request';
        const lines = [
            `Your <strong>${label}</strong> has been approved and is now confirmed.`,
            adminComments ? `Admin note: ${adminComments}` : '',
            'You can view the details in your CampusFlow dashboard.'
        ].filter(Boolean);
        const html = buildEmailHtml(
            'Request Approved ✓',
            `Hi ${user[0].name},`,
            lines,
            'This is an automated notification from CampusFlow.'
        );
        await sendEmail(user[0].email, subject, html, userId, 'approval');
    } catch (err) {
        console.error('notifyApproval error:', err);
    }
}

async function notifyRejection(userId, requestType, requestId, rejectionReason = '') {
    if (!(await shouldNotify(userId))) return;
    try {
        const [user] = await db.execute('SELECT email, name FROM USERS WHERE user_id = ?', [userId]);
        if (!user.length) return;
        const subject = `Declined: Your ${requestType} request #${requestId}`;
        const label = requestType === 'Booking' ? 'booking' : 'lending request';
        const lines = [
            `Your <strong>${label}</strong> request could not be approved at this time.`,
            rejectionReason ? `Reason: ${rejectionReason}` : '',
            'If you have questions, please contact the administration.'
        ].filter(Boolean);
        const html = buildEmailHtml(
            'Request Declined',
            `Hi ${user[0].name},`,
            lines,
            'This is an automated notification from CampusFlow.'
        );
        await sendEmail(user[0].email, subject, html, userId, 'rejection');
    } catch (err) {
        console.error('notifyRejection error:', err);
    }
}

async function notifyDueReminder(userId, lendingId, equipmentName, dueTime) {
    if (!(await shouldNotify(userId))) return;
    try {
        const [user] = await db.execute('SELECT email, name FROM USERS WHERE user_id = ?', [userId]);
        if (!user.length) return;
        const subject = `Reminder: Return "${equipmentName}" by ${dueTime}`;
        const html = buildEmailHtml(
            'Equipment Due Reminder ⏰',
            `Hi ${user[0].name},`,
            [
                `Your borrowed item <strong>"${equipmentName}"</strong> is due for return by <strong>${dueTime}</strong>.`,
                'Please return it to the equipment desk on time to avoid penalties.',
                '<a href="http://localhost:5173/my-requests" style="display:inline-block;padding:10px 24px;background:#22d3ee;color:#0f172a;text-decoration:none;border-radius:8px;font-weight:700;font-size:14px;margin-top:8px;">View My Requests</a>'
            ],
            'Thank you for using CampusFlow.'
        );
        await sendEmail(user[0].email, subject, html, userId, 'due_reminder');
    } catch (err) {
        console.error('notifyDueReminder error:', err);
    }
}

async function notifyWaitlistPromotion(userId, requestType, requestId, resourceName) {
    if (!(await shouldNotify(userId))) return;
    try {
        const [user] = await db.execute('SELECT email, name FROM USERS WHERE user_id = ?', [userId]);
        if (!user.length) return;
        const subject = `Great news! Your waitlist spot for "${resourceName}" is ready`;
        const label = requestType === 'Booking' ? 'booking' : 'lending';
        const html = buildEmailHtml(
            'Waitlist Promotion 🎉',
            `Hi ${user[0].name},`,
            [
                `A spot opened up for <strong>"${resourceName}"</strong> and you have been promoted from the waitlist.`,
                `Your ${label} request has been automatically approved.`,
                '<a href="http://localhost:5173/my-requests" style="display:inline-block;padding:10px 24px;background:#22d3ee;color:#0f172a;text-decoration:none;border-radius:8px;font-weight:700;font-size:14px;margin-top:8px;">View My Requests</a>'
            ],
            'This is an automated notification from CampusFlow.'
        );
        await sendEmail(user[0].email, subject, html, userId, 'waitlist_promotion');
    } catch (err) {
        console.error('notifyWaitlistPromotion error:', err);
    }
}

async function notifyReturnConfirmation(userId, equipmentName) {
    if (!(await shouldNotify(userId))) return;
    try {
        const [user] = await db.execute('SELECT email, name FROM USERS WHERE user_id = ?', [userId]);
        if (!user.length) return;
        const subject = `Return confirmed: "${equipmentName}"`;
        const html = buildEmailHtml(
            'Return Confirmed ✓',
            `Hi ${user[0].name},`,
            [
                `Your return of <strong>"${equipmentName}"</strong> has been confirmed.`,
                'Thank you for returning the equipment on time.'
            ],
            'This is an automated notification from CampusFlow.'
        );
        await sendEmail(user[0].email, subject, html, userId, 'return_confirmation');
    } catch (err) {
        console.error('notifyReturnConfirmation error:', err);
    }
}

module.exports = {
    sendEmail, notifyApproval, notifyRejection,
    notifyDueReminder, notifyWaitlistPromotion, notifyReturnConfirmation
};
