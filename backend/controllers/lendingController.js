const crypto = require('crypto');
const db = require('../config/db');
const { addToWaitlist, promoteNext } = require('./waitlistController');
const { logAudit } = require('../utils/audit');
const { notifyApproval, notifyReturnConfirmation } = require('../utils/notify');

exports.createLending = async (req, res) => {
    const { equipment_id, lending_date, start_time, end_time, purpose } = req.body;
    const user_id = req.user.id;

    if (!equipment_id || !lending_date || !start_time || !end_time || !purpose) {
        return res.status(400).json({ error: 'All fields are required.' });
    }

    if (end_time <= start_time) {
        return res.status(400).json({ error: 'End time must be after start time.' });
    }

    try {
        // Check active penalties
        const [penaltyRows] = await db.execute(
            "SELECT 1 FROM PENALTIES WHERE user_id = ? AND status = 'Active' LIMIT 1",
            [user_id]
        );
        if (penaltyRows.length > 0) {
            return res.status(403).json({ error: 'You have overdue items. Please return them first.' });
        }

        // Check equipment status
        const [equipRows] = await db.execute(
            "SELECT * FROM EQUIPMENT WHERE equipment_id = ?",
            [equipment_id]
        );

        if (equipRows.length === 0) {
            return res.status(404).json({ error: 'Equipment not found.' });
        }

        if (equipRows[0].status !== 'Available') {
            return res.status(409).json({ error: `Equipment is currently ${equipRows[0].status} and cannot be borrowed.` });
        }

        // Conflict check — ignore expired lendings
        const [conflicts] = await db.execute(
            `SELECT lending_id FROM LENDING
             WHERE equipment_id = ?
               AND lending_date = ?
               AND status IN ('Approved', 'Pending')
               AND CONCAT(lending_date, ' ', end_time) > NOW()
               AND (start_time < ? AND end_time > ?)`,
            [equipment_id, lending_date, end_time, start_time]
        );

        const hasConflict = conflicts.length > 0;

        if (hasConflict) {
            const waitlistResult = await addToWaitlist(
                user_id, 'Lending', null, equipment_id, lending_date, start_time, end_time,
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
                `INSERT INTO LENDING (user_id, equipment_id, lending_date, start_time, end_time, purpose, status, checkin_token)
                 VALUES (?, ?, ?, ?, ?, ?, 'Approved', ?)`,
                [user_id, equipment_id, lending_date, start_time, end_time, purpose, token]
            );

            await connection.execute(
                `INSERT INTO APPROVALS (admin_id, request_type, request_id, status, comments)
                 VALUES (NULL, 'Lending', ?, 'Approved', 'Auto‑approved – equipment available')`,
                [result.insertId]
            );

            await connection.execute(
                "UPDATE EQUIPMENT SET status = 'Borrowed' WHERE equipment_id = ?",
                [equipment_id]
            );

            await connection.commit();

            await logAudit({
                userId: user_id, username: req.user.name || 'Unknown', role: req.user.role || 'Faculty',
                tableName: 'LENDING', recordId: result.insertId, actionType: 'INSERT',
                newValue: { equipment_id, lending_date, start_time, end_time, purpose, status: 'Approved' }
            });

            notifyApproval(user_id, 'Lending', result.insertId, 'Auto-approved – equipment available').catch(() => {});

            res.status(201).json({
                message: 'Lending automatically approved! Equipment is ready for pickup.',
                lending_id: result.insertId,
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
        res.status(500).json({ error: 'Failed to create lending request.' });
    }
};

exports.getMyLendings = async (req, res) => {
    const user_id = req.user.id;
    try {
        const [rows] = await db.execute(
            `SELECT l.*, e.name AS equipment_name, e.type AS equipment_type, e.status AS equipment_status,
                    a.comments AS admin_remark,
                    a.status AS approval_status,
                    adm.name AS admin_name,
                    a.admin_id AS approval_admin_id,
                    CONCAT(l.lending_date, ' ', l.end_time) < NOW() AS isExpired
             FROM LENDING l
             JOIN EQUIPMENT e ON l.equipment_id = e.equipment_id
             LEFT JOIN APPROVALS a ON a.request_type = 'Lending' AND a.request_id = l.lending_id
             LEFT JOIN USERS adm ON a.admin_id = adm.user_id
             WHERE l.user_id = ?
             ORDER BY l.created_at DESC`,
            [user_id]
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch lending requests.' });
    }
};

exports.returnEquipment = async (req, res) => {
    const { id } = req.params;

    try {
        const [rows] = await db.execute(
            "SELECT * FROM LENDING WHERE lending_id = ?",
            [id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ error: 'Lending record not found.' });
        }

        const lending = rows[0];

        if (lending.status !== 'Approved') {
            return res.status(400).json({ error: 'Only approved lendings can be returned.' });
        }

        const connection = await db.getConnection();
        await connection.beginTransaction();

        try {
            await connection.execute(
                "UPDATE LENDING SET status = 'Returned', returned_datetime = NOW() WHERE lending_id = ?",
                [id]
            );
            await connection.execute(
                "UPDATE EQUIPMENT SET status = 'Available' WHERE equipment_id = ?",
                [lending.equipment_id]
            );
            await connection.commit();

            await logAudit({
                userId: req.user.id, username: req.user.name || 'Unknown', role: req.user.role || 'Faculty',
                tableName: 'LENDING', recordId: id, actionType: 'RETURN',
                oldValue: { status: lending.status }, newValue: { status: 'Returned', returned_datetime: new Date().toISOString() }
            });

            await db.execute(
                "UPDATE PENALTIES SET status = 'Paid' WHERE lending_id = ? AND status = 'Active'",
                [id]
            );

            const [[equipRow]] = await db.execute('SELECT name FROM EQUIPMENT WHERE equipment_id = ?', [lending.equipment_id]);
            notifyReturnConfirmation(lending.user_id, equipRow?.name || 'Equipment').catch(() => {});

            res.json({ message: 'Equipment returned successfully.' });
        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to process return.' });
    }
};

exports.cancelLending = async (req, res) => {
    const { id } = req.params;
    const user_id = req.user.id;

    try {
        const [rows] = await db.execute(
            "SELECT * FROM LENDING WHERE lending_id = ? AND user_id = ?",
            [id, user_id]
        );

        if (rows.length === 0) {
            return res.status(404).json({ error: 'Lending record not found or not yours.' });
        }

        if (rows[0].status !== 'Pending') {
            return res.status(400).json({ error: 'Only pending lending requests can be cancelled.' });
        }

        const lending = rows[0];

        await db.execute(
            "UPDATE LENDING SET status = 'Rejected' WHERE lending_id = ?",
            [id]
        );

        await logAudit({
            userId: user_id, username: req.user.name || 'Unknown', role: req.user.role || 'Faculty',
            tableName: 'LENDING', recordId: id, actionType: 'CANCEL',
            oldValue: { status: lending.status }, newValue: { status: 'Rejected' }
        });

        await promoteNext(null, lending.equipment_id, lending.lending_date, lending.start_time, lending.end_time, 'Lending');

        res.json({ message: 'Lending request cancelled.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to cancel lending request.' });
    }
};
