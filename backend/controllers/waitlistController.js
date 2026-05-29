const crypto = require('crypto');
const db = require('../config/db');
const { logAudit } = require('../utils/audit');
const { notifyWaitlistPromotion } = require('../utils/notify');

async function addToWaitlist(user_id, request_type, resource_id, equipment_id, requested_date, start_time, end_time, auditInfo = null) {
    let positionQuery, positionParams;
    if (request_type === 'Booking') {
        positionQuery = `SELECT COALESCE(MAX(position), 0) + 1 AS next_pos FROM WAITLIST
                         WHERE request_type = 'Booking' AND resource_id = ? AND requested_date = ? AND start_time = ? AND end_time = ? AND status = 'Waiting'`;
        positionParams = [resource_id, requested_date, start_time, end_time];
    } else {
        positionQuery = `SELECT COALESCE(MAX(position), 0) + 1 AS next_pos FROM WAITLIST
                         WHERE request_type = 'Lending' AND equipment_id = ? AND requested_date = ? AND start_time = ? AND end_time = ? AND status = 'Waiting'`;
        positionParams = [equipment_id, requested_date, start_time, end_time];
    }

    const [[{ next_pos }]] = await db.execute(positionQuery, positionParams);

    await db.execute(
        `INSERT INTO WAITLIST (user_id, request_type, resource_id, equipment_id, requested_date, start_time, end_time, position, status)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, 'Waiting')`,
        [user_id, request_type, resource_id || null, equipment_id || null, requested_date, start_time, end_time, next_pos]
    );

    if (auditInfo) {
        const [waitlistRows] = await db.execute(
            "SELECT waitlist_id FROM WAITLIST WHERE user_id = ? AND request_type = ? AND requested_date = ? AND start_time = ? AND end_time = ? AND status = 'Waiting' ORDER BY created_at DESC LIMIT 1",
            [user_id, request_type, requested_date, start_time, end_time]
        );
        if (waitlistRows.length > 0) {
            await logAudit({
                userId: auditInfo.userId,
                username: auditInfo.username,
                role: auditInfo.role,
                tableName: 'WAITLIST',
                recordId: waitlistRows[0].waitlist_id,
                actionType: 'INSERT',
                newValue: { request_type, resource_id, equipment_id, requested_date, start_time, end_time, position: next_pos }
            });
        }
    }

    return { status: 'waitlisted', position: next_pos };
}

async function promoteNext(resourceId, equipmentId, date, startTime, endTime, requestType) {
    let query, params;
    if (requestType === 'Booking') {
        query = `SELECT * FROM WAITLIST
                 WHERE request_type = 'Booking' AND resource_id = ? AND requested_date = ? AND start_time = ? AND end_time = ? AND status = 'Waiting'
                 ORDER BY position ASC LIMIT 1`;
        params = [resourceId, date, startTime, endTime];
    } else {
        query = `SELECT * FROM WAITLIST
                 WHERE request_type = 'Lending' AND equipment_id = ? AND requested_date = ? AND start_time = ? AND end_time = ? AND status = 'Waiting'
                 ORDER BY position ASC LIMIT 1`;
        params = [equipmentId, date, startTime, endTime];
    }

    const [waiting] = await db.execute(query, params);
    if (waiting.length === 0) return null;

    const entry = waiting[0];
    const connection = await db.getConnection();

    try {
        await connection.beginTransaction();

        if (requestType === 'Booking') {
            const token = crypto.randomUUID();
            const [result] = await connection.execute(
                `INSERT INTO BOOKINGS (user_id, resource_id, booking_date, start_time, end_time, purpose, status, checkin_token)
                 VALUES (?, ?, ?, ?, ?, 'Auto-promoted from waitlist', 'Approved', ?)`,
                [entry.user_id, resourceId, date, startTime, endTime, token]
            );

            await connection.execute(
                `INSERT INTO APPROVALS (admin_id, request_type, request_id, status, comments)
                 VALUES (NULL, 'Booking', ?, 'Approved', 'Auto-approved - promoted from waitlist')`,
                [result.insertId]
            );
        } else {
            const token = crypto.randomUUID();
            const [result] = await connection.execute(
                `INSERT INTO LENDING (user_id, equipment_id, lending_date, start_time, end_time, purpose, status, checkin_token)
                 VALUES (?, ?, ?, ?, ?, 'Auto-promoted from waitlist', 'Approved', ?)`,
                [entry.user_id, equipmentId, date, startTime, endTime, token]
            );

            await connection.execute(
                `INSERT INTO APPROVALS (admin_id, request_type, request_id, status, comments)
                 VALUES (NULL, 'Lending', ?, 'Approved', 'Auto-approved - promoted from waitlist')`,
                [result.insertId]
            );

            await connection.execute(
                "UPDATE EQUIPMENT SET status = 'Borrowed' WHERE equipment_id = ?",
                [equipmentId]
            );
        }

        await connection.execute(
            "UPDATE WAITLIST SET status = 'Promoted' WHERE waitlist_id = ?",
            [entry.waitlist_id]
        );

        await connection.commit();

        const [[nameRow]] = requestType === 'Booking'
            ? await db.execute('SELECT name FROM RESOURCES WHERE resource_id = ?', [resourceId])
            : await db.execute('SELECT name FROM EQUIPMENT WHERE equipment_id = ?', [equipmentId]);
        notifyWaitlistPromotion(entry.user_id, requestType, entry.waitlist_id, nameRow?.name || 'Item').catch(() => {});

        return entry;
    } catch (err) {
        await connection.rollback();
        throw err;
    } finally {
        connection.release();
    }
}

exports.getMyWaitlist = async (req, res) => {
    const user_id = req.user.id;
    try {
        const [rows] = await db.execute(
            `SELECT w.*,
                    CASE WHEN w.request_type = 'Booking' THEN r.name ELSE e.name END AS item_name,
                    CASE WHEN w.request_type = 'Booking' THEN r.type ELSE e.type END AS item_type
             FROM WAITLIST w
             LEFT JOIN RESOURCES r ON w.resource_id = r.resource_id AND w.request_type = 'Booking'
             LEFT JOIN EQUIPMENT e ON w.equipment_id = e.equipment_id AND w.request_type = 'Lending'
             WHERE w.user_id = ?
             ORDER BY w.created_at DESC`,
            [user_id]
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch waitlist.' });
    }
};

exports.leaveWaitlist = async (req, res) => {
    const { id } = req.params;
    const user_id = req.user.id;

    try {
        const [rows] = await db.execute(
            "SELECT * FROM WAITLIST WHERE waitlist_id = ? AND user_id = ?",
            [id, user_id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ error: 'Waitlist entry not found or not yours.' });
        }
        if (rows[0].status !== 'Waiting') {
            return res.status(400).json({ error: 'Only active waitlist entries can be removed.' });
        }

        await db.execute(
            "UPDATE WAITLIST SET status = 'Expired' WHERE waitlist_id = ?",
            [id]
        );

        await logAudit({
            userId: user_id, username: req.user.name || 'Unknown', role: req.user.role || 'Faculty',
            tableName: 'WAITLIST', recordId: id, actionType: 'CANCEL',
            oldValue: { status: rows[0].status }, newValue: { status: 'Expired' }
        });

        res.json({ message: 'Removed from waitlist.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to leave waitlist.' });
    }
};

exports.addToWaitlist = addToWaitlist;
exports.promoteNext = promoteNext;
