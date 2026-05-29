const crypto = require('crypto');
const db = require('../config/db');
const { addToWaitlist, promoteNext } = require('./waitlistController');
const { logAudit } = require('../utils/audit');
const { notifyApproval } = require('../utils/notify');

exports.createBooking = async (req, res) => {
    const { resource_id, booking_date, start_time, end_time, purpose } = req.body;
    const user_id = req.user.id;

    if (!resource_id || !booking_date || !start_time || !end_time || !purpose) {
        return res.status(400).json({ error: 'All fields are required.' });
    }

    if (end_time <= start_time) {
        return res.status(400).json({ error: 'End time must be after start time.' });
    }

    try {
        // Check if resource exists and is not under maintenance
        const [resourceRows] = await db.execute("SELECT status FROM RESOURCES WHERE resource_id = ?", [resource_id]);
        if (resourceRows.length === 0) return res.status(404).json({ error: 'Resource not found.' });
        if (resourceRows[0].status === 'maintenance') {
            return res.status(400).json({ error: 'Resource is currently under maintenance and cannot be booked.' });
        }

        // Conflict check — ignore expired bookings (end time already passed)
        const [conflicts] = await db.execute(
            `SELECT booking_id FROM BOOKINGS
             WHERE resource_id = ?
               AND booking_date = ?
               AND status IN ('Approved', 'Pending')
               AND CONCAT(booking_date, ' ', end_time) > NOW()
               AND (start_time < ? AND end_time > ?)`,
            [resource_id, booking_date, end_time, start_time]
        );

        const hasConflict = conflicts.length > 0;

        if (hasConflict) {
            const waitlistResult = await addToWaitlist(
                user_id, 'Booking', resource_id, null, booking_date, start_time, end_time,
                { userId: user_id, username: req.user.name || 'Unknown', role: req.user.role || 'Faculty' }
            );
            return res.status(409).json({
                status: 'waitlisted',
                position: waitlistResult.position,
                message: 'Slot full. You have been added to the waitlist.'
            });
        }

        const connection = await db.getConnection();
        await connection.beginTransaction();
        try {
            const token = crypto.randomUUID();
            const [result] = await connection.execute(
                `INSERT INTO BOOKINGS (user_id, resource_id, booking_date, start_time, end_time, purpose, status, checkin_token)
                 VALUES (?, ?, ?, ?, ?, ?, 'Approved', ?)`,
                [user_id, resource_id, booking_date, start_time, end_time, purpose, token]
            );

            await connection.execute(
                `INSERT INTO APPROVALS (admin_id, request_type, request_id, status, comments)
                 VALUES (NULL, 'Booking', ?, 'Approved', 'Auto‑approved – no conflict detected')`,
                [result.insertId]
            );

            await connection.commit();

            await logAudit({
                userId: user_id, username: req.user.name || 'Unknown', role: req.user.role || 'Faculty',
                tableName: 'BOOKINGS', recordId: result.insertId, actionType: 'INSERT',
                newValue: { resource_id, booking_date, start_time, end_time, purpose, status: 'Approved' }
            });

            notifyApproval(user_id, 'Booking', result.insertId, 'Auto-approved – no conflict').catch(() => {});

            res.status(201).json({
                message: 'Booking automatically approved! Your slot is confirmed.',
                booking_id: result.insertId,
                autoApproved: true
            });
        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }
    } catch (err) {
        console.error(err);
        if (err.code === 'ER_SIGNAL_EXCEPTION') {
            return res.status(409).json({ error: err.message, autoApproved: false });
        }
        res.status(500).json({ error: 'Failed to create booking.' });
    }
};

exports.getMyBookings = async (req, res) => {
    const user_id = req.user.id;
    try {
        const [rows] = await db.execute(
            `SELECT b.*, r.name AS resource_name, r.type AS resource_type, r.location,
                    a.comments AS admin_remark,
                    a.status AS approval_status,
                    adm.name AS admin_name,
                    a.admin_id AS approval_admin_id,
                    CONCAT(b.booking_date, ' ', b.end_time) < NOW() AS isExpired
             FROM BOOKINGS b
             JOIN RESOURCES r ON b.resource_id = r.resource_id
             LEFT JOIN APPROVALS a ON a.request_type = 'Booking' AND a.request_id = b.booking_id
             LEFT JOIN USERS adm ON a.admin_id = adm.user_id
             WHERE b.user_id = ?
             ORDER BY b.created_at DESC`,
            [user_id]
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch bookings.' });
    }
};

exports.createRecurringBooking = async (req, res) => {
    const { resource_id, start_date, end_date, start_time, end_time, recurrence, weekdays, purpose } = req.body;
    const user_id = req.user.id;

    if (!resource_id || !start_date || !end_date || !start_time || !end_time || !recurrence || !purpose) {
        return res.status(400).json({ error: 'All fields are required.' });
    }

    if (end_time <= start_time) {
        return res.status(400).json({ error: 'End time must be after start time.' });
    }

    const allowed = ['daily', 'weekly', 'weekdays'];
    if (!allowed.includes(recurrence)) {
        return res.status(400).json({ error: 'Recurrence must be daily, weekly, or weekdays.' });
    }

    try {
        const [resourceRows] = await db.execute("SELECT status FROM RESOURCES WHERE resource_id = ?", [resource_id]);
        if (resourceRows.length === 0) return res.status(404).json({ error: 'Resource not found.' });
        if (resourceRows[0].status === 'maintenance') {
            return res.status(400).json({ error: 'Resource is currently under maintenance.' });
        }

        const dates = [];
        const current = new Date(start_date);
        const end = new Date(end_date);
        const weekdayMap = { sunday: 0, monday: 1, tuesday: 2, wednesday: 3, thursday: 4, friday: 5, saturday: 6 };
        const activeWeekdays = weekdays && weekdays.length > 0 ? weekdays.map((d) => weekdayMap[d.toLowerCase()]) : [];

        while (current <= end) {
            const dateStr = current.toISOString().split('T')[0];
            let include = false;
            if (recurrence === 'daily') include = true;
            else if (recurrence === 'weekdays') include = current.getDay() >= 1 && current.getDay() <= 5;
            else if (recurrence === 'weekly') include = activeWeekdays.includes(current.getDay());
            if (include) dates.push(dateStr);
            current.setDate(current.getDate() + 1);
        }

        if (dates.length === 0) {
            return res.status(400).json({ error: 'No valid dates in the given range.' });
        }

        const [conflicts] = await db.execute(
            `SELECT booking_date FROM BOOKINGS
             WHERE resource_id = ?
               AND booking_date IN (${dates.map(() => '?').join(',')})
               AND status IN ('Approved', 'Pending')
               AND CONCAT(booking_date, ' ', end_time) > NOW()
               AND (start_time < ? AND end_time > ?)`,
            [resource_id, ...dates, end_time, start_time]
        );

        if (conflicts.length > 0) {
            return res.status(409).json({
                error: `Conflict on ${conflicts[0].booking_date}. Entire series rejected.`,
                conflictDate: conflicts[0].booking_date,
                createdCount: 0
            });
        }

        const groupId = crypto.randomUUID();
        const rule = JSON.stringify({ recurrence, start_date, end_date, weekdays });
        const createdIds = [];

        const connection = await db.getConnection();
        await connection.beginTransaction();
        try {
            for (const date of dates) {
                const token = crypto.randomUUID();
                const [result] = await connection.execute(
                    `INSERT INTO BOOKINGS (user_id, resource_id, booking_date, start_time, end_time, purpose, status, checkin_token, recurring_group_id, recurrence_rule)
                     VALUES (?, ?, ?, ?, ?, ?, 'Approved', ?, ?, ?)`,
                    [user_id, resource_id, date, start_time, end_time, purpose, token, groupId, rule]
                );

                await connection.execute(
                    `INSERT INTO APPROVALS (admin_id, request_type, request_id, status, comments)
                     VALUES (NULL, 'Booking', ?, 'Approved', 'Auto‑approved – recurring series')`,
                    [result.insertId]
                );

                createdIds.push(result.insertId);
            }

            const actionId = crypto.randomUUID();
            for (const id of createdIds) {
                await logAudit({
                    userId: user_id, username: req.user.name || 'Unknown', role: req.user.role || 'Faculty',
                    tableName: 'BOOKINGS', recordId: id, actionType: 'INSERT',
                    newValue: { resource_id, start_time, end_time, purpose, status: 'Approved', recurring_group_id: groupId },
                    actionId
                });
            }

            await connection.commit();

            notifyApproval(user_id, 'Booking', createdIds[0], `Recurring series: ${createdIds.length} bookings auto-approved`).catch(() => {});

            res.status(201).json({
                message: `Recurring series created: ${createdIds.length} bookings auto-approved.`,
                booking_ids: createdIds,
                recurring_group_id: groupId,
                count: createdIds.length
            });
        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }
    } catch (err) {
        console.error(err);
        if (err.code === 'ER_SIGNAL_EXCEPTION') {
            return res.status(409).json({ error: err.message });
        }
        res.status(500).json({ error: 'Failed to create recurring bookings.' });
    }
};

exports.cancelBooking = async (req, res) => {
    const { id } = req.params;
    const user_id = req.user.id;
    const cancelAll = req.query.cancel_all === 'true';

    try {
        const [rows] = await db.execute(
            'SELECT * FROM BOOKINGS WHERE booking_id = ? AND user_id = ?',
            [id, user_id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ error: 'Booking not found or not yours.' });
        }

        const booking = rows[0];

        if (booking.status !== 'Pending') {
            return res.status(400).json({ error: 'Only pending bookings can be cancelled.' });
        }

        if (cancelAll && booking.recurring_group_id) {
            await db.execute(
                "UPDATE BOOKINGS SET status = 'Rejected' WHERE recurring_group_id = ? AND user_id = ? AND status = 'Pending'",
                [booking.recurring_group_id, user_id]
            );
            const actionId = crypto.randomUUID();
            await logAudit({
                userId: user_id, username: req.user.name || 'Unknown', role: req.user.role || 'Faculty',
                tableName: 'BOOKINGS', recordId: id, actionType: 'CANCEL',
                oldValue: { status: 'Pending' }, newValue: { status: 'Rejected', recurring_group_id: booking.recurring_group_id },
                actionId
            });
            return res.json({ message: 'All future recurring bookings cancelled.' });
        }

        await db.execute(
            "UPDATE BOOKINGS SET status = 'Rejected' WHERE booking_id = ?",
            [id]
        );

        await logAudit({
            userId: user_id, username: req.user.name || 'Unknown', role: req.user.role || 'Faculty',
            tableName: 'BOOKINGS', recordId: id, actionType: 'CANCEL',
            oldValue: { status: booking.status }, newValue: { status: 'Rejected' }
        });

        await promoteNext(booking.resource_id, null, booking.booking_date, booking.start_time, booking.end_time, 'Booking');

        res.json({ message: 'Booking cancelled successfully.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to cancel booking.' });
    }
};
