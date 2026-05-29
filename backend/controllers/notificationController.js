const db = require('../config/db');

exports.getPreferences = async (req, res) => {
    const user_id = req.user.id;
    try {
        const [rows] = await db.execute(
            'SELECT * FROM USER_NOTIFICATION_PREFERENCES WHERE user_id = ?',
            [user_id]
        );
        if (rows.length === 0) {
            await db.execute(
                'INSERT INTO USER_NOTIFICATION_PREFERENCES (user_id) VALUES (?)',
                [user_id]
            );
            return res.json({ email_notifications: true, push_notifications: false, reminder_hours_before: 24 });
        }
        res.json(rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch preferences.' });
    }
};

exports.updatePreferences = async (req, res) => {
    const user_id = req.user.id;
    const { email_notifications, push_notifications, reminder_hours_before } = req.body;

    try {
        await db.execute(
            `INSERT INTO USER_NOTIFICATION_PREFERENCES (user_id, email_notifications, push_notifications, reminder_hours_before)
             VALUES (?, ?, ?, ?)
             ON DUPLICATE KEY UPDATE
                email_notifications = VALUES(email_notifications),
                push_notifications = VALUES(push_notifications),
                reminder_hours_before = VALUES(reminder_hours_before)`,
            [
                user_id,
                email_notifications !== undefined ? email_notifications : true,
                push_notifications !== undefined ? push_notifications : false,
                reminder_hours_before || 24
            ]
        );
        res.json({ success: true, message: 'Preferences updated.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update preferences.' });
    }
};

exports.getNotificationLogs = async (req, res) => {
    const user_id = req.user.id;
    const limit = parseInt(req.query.limit) || 20;
    try {
        const [rows] = await db.execute(
            `SELECT * FROM NOTIFICATION_LOGS WHERE user_id = ? ORDER BY sent_at DESC LIMIT ${limit}`,
            [user_id]
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch notification logs.' });
    }
};
