const crypto = require('crypto');
const db = require('../config/db');
const { promoteNext } = require('./waitlistController');
const { logAudit, generateActionId } = require('../utils/audit');
const { notifyApproval, notifyRejection } = require('../utils/notify');

// --- PENDING BOOKINGS ---
exports.getPendingBookings = async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT b.*, u.name AS user_name, u.email AS user_email,
                    r.name AS resource_name, r.type AS resource_type, r.location
             FROM BOOKINGS b
             JOIN USERS u ON b.user_id = u.user_id
             JOIN RESOURCES r ON b.resource_id = r.resource_id
             WHERE b.status = 'Pending'
             ORDER BY b.created_at ASC`
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch pending bookings.' });
    }
};

exports.approveBooking = async (req, res) => {
    const { id } = req.params;
    const { comments } = req.body;
    const admin_id = req.user.id;

    try {
        const [rows] = await db.execute(
            "SELECT * FROM BOOKINGS WHERE booking_id = ?", [id]
        );
        if (rows.length === 0) return res.status(404).json({ error: 'Booking not found.' });
        if (rows[0].status !== 'Pending') return res.status(400).json({ error: 'Booking is not pending.' });

        const booking = rows[0];

        const [conflicts] = await db.execute(
            `SELECT booking_id FROM BOOKINGS
             WHERE resource_id = ?
               AND booking_date = ?
               AND status = 'Approved'
               AND booking_id != ?
               AND (start_time < ? AND end_time > ?)`,
            [booking.resource_id, booking.booking_date, id, booking.end_time, booking.start_time]
        );

        if (conflicts.length > 0) {
            return res.status(409).json({ error: 'Cannot approve: conflicts with another approved booking.' });
        }

        const connection = await db.getConnection();
        await connection.beginTransaction();
        try {
            const token = crypto.randomUUID();
            await connection.execute(
                "UPDATE BOOKINGS SET status = 'Approved', checkin_token = ? WHERE booking_id = ?", [token, id]
            );
            await connection.execute(
                `INSERT INTO APPROVALS (admin_id, request_type, request_id, status, comments)
                 VALUES (?, 'Booking', ?, 'Approved', ?)`,
                [admin_id, id, comments || 'Approved by admin']
            );
            await connection.commit();

            await logAudit({
                userId: admin_id, username: req.user.name || 'Admin', role: 'admin',
                tableName: 'BOOKINGS', recordId: id, actionType: 'APPROVE',
                oldValue: { status: booking.status }, newValue: { status: 'Approved' }
            });

            notifyApproval(booking.user_id, 'Booking', id, comments).catch(() => {});

            res.json({ message: 'Booking approved successfully.' });
        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to approve booking.' });
    }
};

exports.rejectBooking = async (req, res) => {
    const { id } = req.params;
    const { comments, reason } = req.body;
    const admin_id = req.user.id;

    try {
        const [rows] = await db.execute(
            "SELECT * FROM BOOKINGS WHERE booking_id = ?", [id]
        );
        if (rows.length === 0) return res.status(404).json({ error: 'Booking not found.' });

        const booking = rows[0];

        const connection = await db.getConnection();
        await connection.beginTransaction();
        try {
            await connection.execute(
                "UPDATE BOOKINGS SET status = 'Rejected' WHERE booking_id = ?", [id]
            );
            await connection.execute(
                `INSERT INTO APPROVALS (admin_id, request_type, request_id, status, comments)
                 VALUES (?, 'Booking', ?, 'Rejected', ?)`,
                [admin_id, id, comments || reason || 'Rejected by admin']
            );
            await connection.commit();

            await logAudit({
                userId: admin_id, username: req.user.name || 'Admin', role: 'admin',
                tableName: 'BOOKINGS', recordId: id, actionType: 'REJECT',
                oldValue: { status: booking.status }, newValue: { status: 'Rejected' }
            });

            notifyRejection(booking.user_id, 'Booking', id, comments || reason).catch(() => {});

            res.json({ message: 'Booking rejected.' });
        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }

        try {
            await promoteNext(booking.resource_id, null, booking.booking_date, booking.start_time, booking.end_time, 'Booking');
        } catch (promoteErr) {
            console.error('Failed to promote next waitlisted user:', promoteErr);
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to reject booking.' });
    }
};

// --- PENDING LENDING ---
exports.getPendingLendings = async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT l.*, u.name AS user_name, u.email AS user_email,
                    e.name AS equipment_name, e.type AS equipment_type, e.status AS equipment_status
             FROM LENDING l
             JOIN USERS u ON l.user_id = u.user_id
             JOIN EQUIPMENT e ON l.equipment_id = e.equipment_id
             WHERE l.status = 'Pending'
             ORDER BY l.created_at ASC`
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch pending lending requests.' });
    }
};

exports.approveLending = async (req, res) => {
    const { id } = req.params;
    const { comments } = req.body;
    const admin_id = req.user.id;

    try {
        const [rows] = await db.execute(
            "SELECT * FROM LENDING WHERE lending_id = ?", [id]
        );
        if (rows.length === 0) return res.status(404).json({ error: 'Lending not found.' });
        if (rows[0].status !== 'Pending') return res.status(400).json({ error: 'Lending is not pending.' });

        const lending = rows[0];

        const [equip] = await db.execute(
            "SELECT status FROM EQUIPMENT WHERE equipment_id = ?", [lending.equipment_id]
        );
        if (equip.length === 0 || equip[0].status !== 'Available') {
            return res.status(409).json({ error: 'Equipment is not available for lending.' });
        }

        const connection = await db.getConnection();
        await connection.beginTransaction();
        try {
            const token = crypto.randomUUID();
            await connection.execute(
                "UPDATE LENDING SET status = 'Approved', checkin_token = ? WHERE lending_id = ?", [token, id]
            );
            await connection.execute(
                "UPDATE EQUIPMENT SET status = 'Borrowed' WHERE equipment_id = ?",
                [lending.equipment_id]
            );
            await connection.execute(
                `INSERT INTO APPROVALS (admin_id, request_type, request_id, status, comments)
                 VALUES (?, 'Lending', ?, 'Approved', ?)`,
                [admin_id, id, comments || 'Approved by admin']
            );
            await connection.commit();

            await logAudit({
                userId: admin_id, username: req.user.name || 'Admin', role: 'admin',
                tableName: 'LENDING', recordId: id, actionType: 'APPROVE',
                oldValue: { status: lending.status }, newValue: { status: 'Approved' }
            });

            notifyApproval(lending.user_id, 'Lending', id, comments).catch(() => {});

            res.json({ message: 'Lending approved. Equipment marked as borrowed.' });
        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to approve lending.' });
    }
};

exports.rejectLending = async (req, res) => {
    const { id } = req.params;
    const { comments, reason } = req.body;
    const admin_id = req.user.id;

    try {
        const [rows] = await db.execute(
            "SELECT * FROM LENDING WHERE lending_id = ?", [id]
        );
        if (rows.length === 0) return res.status(404).json({ error: 'Lending not found.' });

        const lending = rows[0];

        const connection = await db.getConnection();
        await connection.beginTransaction();
        try {
            await connection.execute(
                "UPDATE LENDING SET status = 'Rejected' WHERE lending_id = ?", [id]
            );
            await connection.execute(
                `INSERT INTO APPROVALS (admin_id, request_type, request_id, status, comments)
                 VALUES (?, 'Lending', ?, 'Rejected', ?)`,
                [admin_id, id, comments || reason || 'Rejected by admin']
            );
            await connection.commit();

            await logAudit({
                userId: admin_id, username: req.user.name || 'Admin', role: 'admin',
                tableName: 'LENDING', recordId: id, actionType: 'REJECT',
                oldValue: { status: lending.status }, newValue: { status: 'Rejected' }
            });

            notifyRejection(lending.user_id, 'Lending', id, comments || reason).catch(() => {});

            res.json({ message: 'Lending rejected.' });
        } catch (err) {
            await connection.rollback();
            throw err;
        } finally {
            connection.release();
        }

        try {
            await promoteNext(null, lending.equipment_id, lending.lending_date, lending.start_time, lending.end_time, 'Lending');
        } catch (promoteErr) {
            console.error('Failed to promote next waitlisted user:', promoteErr);
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to reject lending.' });
    }
};

// --- ADD RESOURCE (Admin Only) ---
exports.addResource = async (req, res) => {
    const { name, type, capacity, description, status } = req.body;

    if (!name || !type || !capacity) {
        return res.status(400).json({ error: 'Name, type, and capacity are required.' });
    }

    const allowedTypes = ['Lab', 'Seminar Hall', 'Project Room', 'Conference Room'];
    if (!allowedTypes.includes(type)) {
        return res.status(400).json({ error: `Invalid type. Must be one of: ${allowedTypes.join(', ')}` });
    }

    if (isNaN(capacity) || capacity <= 0) {
        return res.status(400).json({ error: 'Capacity must be a positive number.' });
    }

    const resourceStatus = status || 'active';
    const allowedStatuses = ['active', 'maintenance'];
    if (!allowedStatuses.includes(resourceStatus)) {
        return res.status(400).json({ error: `Invalid status. Must be one of: ${allowedStatuses.join(', ')}` });
    }

    try {
        const [existing] = await db.execute(
            "SELECT * FROM RESOURCES WHERE LOWER(name) = LOWER(?)", [name]
        );
        if (existing.length > 0) {
            return res.status(409).json({ error: 'A resource with this name already exists.' });
        }

        const [result] = await db.execute(
            "INSERT INTO RESOURCES (name, type, capacity, description, status) VALUES (?, ?, ?, ?, ?)",
            [name, type, capacity, description || null, resourceStatus]
        );

        const [newResource] = await db.execute(
            "SELECT * FROM RESOURCES WHERE resource_id = ?", [result.insertId]
        );

        await logAudit({
            userId: req.user.id, username: req.user.name || 'Admin', role: 'admin',
            tableName: 'RESOURCES', recordId: result.insertId, actionType: 'INSERT',
            newValue: { name, type, capacity, description, status: resourceStatus }
        });

        res.status(201).json(newResource[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to add resource.' });
    }
};

// --- ADD EQUIPMENT (Admin Only) ---
exports.addEquipment = async (req, res) => {
    const { name, type, status, image_url } = req.body;

    if (!name || !type) {
        return res.status(400).json({ error: 'Name and type are required.' });
    }

    const allowedCategories = ['Laptop', 'Projector', 'Camera', 'Microphone', 'Speaker'];
    if (!allowedCategories.includes(type)) {
        return res.status(400).json({ error: `Invalid type. Must be one of: ${allowedCategories.join(', ')}` });
    }

    const equipStatus = status || 'Available';
    const allowedStatuses = ['Available', 'Borrowed', 'Returned', 'Overdue', 'Maintenance'];
    if (!allowedStatuses.includes(equipStatus)) {
        return res.status(400).json({ error: `Invalid status. Must be one of: ${allowedStatuses.join(', ')}` });
    }

    try {
        const [existing] = await db.execute(
            "SELECT * FROM EQUIPMENT WHERE LOWER(name) = LOWER(?)", [name]
        );
        if (existing.length > 0) {
            return res.status(409).json({ error: 'Equipment with this name already exists.' });
        }

        const [result] = await db.execute(
            "INSERT INTO EQUIPMENT (name, type, status, image_url) VALUES (?, ?, ?, ?)",
            [name, type, equipStatus, image_url || null]
        );

        const [newEquipment] = await db.execute(
            "SELECT * FROM EQUIPMENT WHERE equipment_id = ?", [result.insertId]
        );

        await logAudit({
            userId: req.user.id, username: req.user.name || 'Admin', role: 'admin',
            tableName: 'EQUIPMENT', recordId: result.insertId, actionType: 'INSERT',
            newValue: { name, type, status: equipStatus }
        });

        res.status(201).json(newEquipment[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to add equipment.' });
    }
};

// --- ANALYTICS ---
exports.getAnalytics = async (req, res) => {
    try {
        const [[totalBookings]] = await db.execute(
            "SELECT COUNT(*) AS total FROM BOOKINGS"
        );
        const [[approvedBookings]] = await db.execute(
            "SELECT COUNT(*) AS total FROM BOOKINGS WHERE status = 'Approved'"
        );
        const [[pendingBookings]] = await db.execute(
            "SELECT COUNT(*) AS total FROM BOOKINGS WHERE status = 'Pending'"
        );
        const [[totalLendings]] = await db.execute(
            "SELECT COUNT(*) AS total FROM LENDING"
        );
        const [[borrowedEquip]] = await db.execute(
            "SELECT COUNT(*) AS total FROM EQUIPMENT WHERE status = 'Borrowed'"
        );
        const [[availableEquip]] = await db.execute(
            "SELECT COUNT(*) AS total FROM EQUIPMENT WHERE status = 'Available'"
        );

        // Most booked resources
        const [topResources] = await db.execute(
            `SELECT r.name, COUNT(b.booking_id) AS booking_count
             FROM BOOKINGS b JOIN RESOURCES r ON b.resource_id = r.resource_id
             WHERE b.status IN ('Approved','Pending')
             GROUP BY r.resource_id, r.name
             ORDER BY booking_count DESC
             LIMIT 5`
        );

        // Monthly booking trend (last 6 months)
        const [monthlyTrend] = await db.execute(
            `SELECT DATE_FORMAT(booking_date, '%Y-%m') AS month, COUNT(*) AS count
             FROM BOOKINGS
             WHERE booking_date >= DATE_SUB(CURDATE(), INTERVAL 6 MONTH)
             GROUP BY month
             ORDER BY month ASC`
        );

        // Equipment usage by category
        const [equipByCategory] = await db.execute(
            `SELECT type AS category,
                    SUM(CASE WHEN status = 'Available' THEN 1 ELSE 0 END) AS available,
                    SUM(CASE WHEN status = 'Borrowed' THEN 1 ELSE 0 END) AS borrowed,
                    COUNT(*) AS total
             FROM EQUIPMENT
             GROUP BY type`
        );

        res.json({
            summary: {
                totalBookings: totalBookings.total,
                approvedBookings: approvedBookings.total,
                pendingBookings: pendingBookings.total,
                totalLendings: totalLendings.total,
                borrowedEquipment: borrowedEquip.total,
                availableEquipment: availableEquip.total
            },
            topResources,
            monthlyTrend,
            equipByCategory
        });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch analytics.' });
    }
};

// --- ALL BOOKINGS (admin view) ---
exports.getAllBookings = async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT b.*, u.name AS user_name, r.name AS resource_name,
                    CONCAT(b.booking_date, ' ', b.end_time) < NOW() AS isExpired
             FROM BOOKINGS b
             JOIN USERS u ON b.user_id = u.user_id
             JOIN RESOURCES r ON b.resource_id = r.resource_id
             ORDER BY b.created_at DESC
             LIMIT 50`
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch bookings.' });
    }
};

// --- UPDATE RESOURCE STATUS ---
exports.updateResourceStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = ['active', 'maintenance'];
    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({ error: `Invalid status. Must be one of: ${allowedStatuses.join(', ')}` });
    }

    try {
        const [rows] = await db.execute("SELECT * FROM RESOURCES WHERE resource_id = ?", [id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Resource not found.' });

        await db.execute("UPDATE RESOURCES SET status = ? WHERE resource_id = ?", [status, id]);

        await logAudit({
            userId: req.user.id, username: req.user.name || 'Admin', role: 'admin',
            tableName: 'RESOURCES', recordId: id, actionType: 'STATUS_CHANGE',
            fieldName: 'status', oldValue: { status: rows[0].status }, newValue: { status }
        });

        const [updated] = await db.execute("SELECT * FROM RESOURCES WHERE resource_id = ?", [id]);
        res.json(updated[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update resource status.' });
    }
};

// --- UPDATE EQUIPMENT STATUS ---
exports.updateEquipmentStatus = async (req, res) => {
    const { id } = req.params;
    const { status } = req.body;

    const allowedStatuses = ['Available', 'Borrowed', 'Overdue', 'Maintenance'];
    if (!allowedStatuses.includes(status)) {
        return res.status(400).json({ error: `Invalid status. Must be one of: ${allowedStatuses.join(', ')}` });
    }

    try {
        const [rows] = await db.execute("SELECT * FROM EQUIPMENT WHERE equipment_id = ?", [id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Equipment not found.' });

        await db.execute("UPDATE EQUIPMENT SET status = ? WHERE equipment_id = ?", [status, id]);

        await logAudit({
            userId: req.user.id, username: req.user.name || 'Admin', role: 'admin',
            tableName: 'EQUIPMENT', recordId: id, actionType: 'STATUS_CHANGE',
            fieldName: 'status', oldValue: { status: rows[0].status }, newValue: { status }
        });

        const [updated] = await db.execute("SELECT * FROM EQUIPMENT WHERE equipment_id = ?", [id]);
        res.json(updated[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to update equipment status.' });
    }
};

// --- AUTO-APPROVED REQUESTS ---
exports.getAutoApproved = async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT a.*,
                    COALESCE(r.name, e.name) AS resource_name,
                    COALESCE(b.booking_date, l.lending_date) AS request_date,
                    COALESCE(b.start_time, l.start_time) AS start_time,
                    COALESCE(b.end_time, l.end_time) AS end_time,
                    COALESCE(b.purpose, l.purpose) AS purpose,
                    COALESCE(b.booking_id, l.lending_id) AS request_id,
                    u.name AS user_name,
                    a.comments AS auto_approve_reason
             FROM APPROVALS a
             LEFT JOIN BOOKINGS b ON a.request_type = 'Booking' AND a.request_id = b.booking_id
             LEFT JOIN LENDING l ON a.request_type = 'Lending' AND a.request_id = l.lending_id
             LEFT JOIN RESOURCES r ON b.resource_id = r.resource_id
             LEFT JOIN EQUIPMENT e ON l.equipment_id = e.equipment_id
             LEFT JOIN USERS u ON u.user_id = COALESCE(b.user_id, l.user_id)
             WHERE a.admin_id IS NULL
             ORDER BY a.created_at DESC`
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch auto-approved requests.' });
    }
};

exports.getAutoApprovedBookings = async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT b.*, u.name AS user_name, u.email AS user_email,
                    r.name AS resource_name, r.type AS resource_type, r.location,
                    a.comments AS auto_approve_reason, a.created_at AS approved_at,
                    CONCAT(b.booking_date, ' ', b.end_time) < NOW() AS isExpired
             FROM BOOKINGS b
             JOIN USERS u ON b.user_id = u.user_id
             JOIN RESOURCES r ON b.resource_id = r.resource_id
             JOIN APPROVALS a ON a.request_type = 'Booking' AND a.request_id = b.booking_id
             WHERE a.admin_id IS NULL
             ORDER BY a.created_at DESC`
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch auto-approved bookings.' });
    }
};

exports.getAutoApprovedLendings = async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT l.*, u.name AS user_name, u.email AS user_email,
                    e.name AS equipment_name, e.type AS equipment_type,
                    a.comments AS auto_approve_reason, a.created_at AS approved_at,
                    CONCAT(l.lending_date, ' ', l.end_time) < NOW() AS isExpired
             FROM LENDING l
             JOIN USERS u ON l.user_id = u.user_id
             JOIN EQUIPMENT e ON l.equipment_id = e.equipment_id
             JOIN APPROVALS a ON a.request_type = 'Lending' AND a.request_id = l.lending_id
             WHERE a.admin_id IS NULL
             ORDER BY a.created_at DESC`
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch auto-approved lendings.' });
    }
};

// --- ALL LENDINGS (admin view) ---
exports.getAllLendings = async (req, res) => {
    try {
        const [rows] = await db.execute(
            `SELECT l.*, u.name AS user_name, e.name AS equipment_name,
                    CONCAT(l.lending_date, ' ', l.end_time) < NOW() AS isExpired
             FROM LENDING l
             JOIN USERS u ON l.user_id = u.user_id
             JOIN EQUIPMENT e ON l.equipment_id = e.equipment_id
             ORDER BY l.created_at DESC
             LIMIT 50`
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch lendings.' });
    }
};

// --- AUDIT LOG: GET LOGS (paginated) ---
exports.getAuditLogs = async (req, res) => {
    const { limit = 50, offset = 0, table_name, action_type, date_from, date_to } = req.query;
    try {
        let query = `SELECT al.* FROM AUDIT_LOG al WHERE 1=1`;
        const params = [];

        if (table_name) {
            query += ` AND al.table_name = ?`;
            params.push(table_name);
        }
        if (action_type) {
            query += ` AND al.action_type = ?`;
            params.push(action_type);
        }
        if (date_from) {
            query += ` AND al.action_timestamp >= ?`;
            params.push(date_from);
        }
        if (date_to) {
            query += ` AND al.action_timestamp <= ?`;
            params.push(date_to);
        }

        const limitNum = parseInt(limit);
        const offsetNum = parseInt(offset);
        query += ` ORDER BY al.action_timestamp DESC LIMIT ${limitNum} OFFSET ${offsetNum}`;

        const [rows] = await db.query(query, params);

        const [[{ total }]] = await db.query(
            `SELECT COUNT(*) AS total FROM AUDIT_LOG al WHERE 1=1` +
            (table_name ? ` AND al.table_name = ?` : '') +
            (action_type ? ` AND al.action_type = ?` : '') +
            (date_from ? ` AND al.action_timestamp >= ?` : '') +
            (date_to ? ` AND al.action_timestamp <= ?` : ''),
            params
        );

        res.json({ logs: rows, total });
    } catch (err) {
        console.error('getAuditLogs error:', err);
        res.status(500).json({ error: 'Failed to fetch audit logs: ' + err.message });
    }
};

// --- UNDO ACTION ---
exports.undoAction = async (req, res) => {
    const { audit_id } = req.body;
    if (!audit_id) return res.status(400).json({ error: 'audit_id is required.' });

    try {
        const [rows] = await db.execute("SELECT * FROM AUDIT_LOG WHERE audit_id = ?", [audit_id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Audit log entry not found.' });

        const log = rows[0];
        if (log.is_undone) return res.status(400).json({ error: 'Action has already been undone.' });

        const undoableTypes = ['INSERT', 'UPDATE', 'DELETE', 'APPROVE', 'REJECT', 'CANCEL', 'STATUS_CHANGE', 'RETURN'];
        if (!undoableTypes.includes(log.action_type)) {
            return res.status(400).json({ error: 'This action type cannot be undone.' });
        }

        const undoActionId = generateActionId();

        if (log.action_type === 'INSERT') {
            await db.execute(`DELETE FROM ${log.table_name} WHERE ${getPK(log.table_name)} = ?`, [log.record_id]);
        } else if (log.action_type === 'DELETE') {
            const oldData = JSON.parse(log.old_value || '{}');
            if (!oldData || Object.keys(oldData).length === 0) {
                return res.status(400).json({ error: 'Cannot undo DELETE: no snapshot available.' });
            }
            await restoreDeletedRow(log.table_name, oldData);
        } else if (log.action_type === 'UPDATE' || log.action_type === 'STATUS_CHANGE') {
            const oldVal = JSON.parse(log.old_value || '{}');
            const pk = getPK(log.table_name);
            await db.execute(
                `UPDATE ${log.table_name} SET ${Object.keys(oldVal).map(k => `${k} = ?`).join(', ')} WHERE ${pk} = ?`,
                [...Object.values(oldVal), log.record_id]
            );
        } else if (log.action_type === 'APPROVE') {
            const pk = getPK(log.table_name);
            await db.execute(`UPDATE ${log.table_name} SET status = 'Pending' WHERE ${pk} = ?`, [log.record_id]);
            if (log.table_name === 'BOOKINGS') {
                await db.execute(
                    "DELETE FROM APPROVALS WHERE request_type = 'Booking' AND request_id = ?",
                    [log.record_id]
                );
            } else if (log.table_name === 'LENDING') {
                await db.execute(
                    "DELETE FROM APPROVALS WHERE request_type = 'Lending' AND request_id = ?",
                    [log.record_id]
                );
                const [lendRow] = await db.execute("SELECT equipment_id FROM LENDING WHERE lending_id = ?", [log.record_id]);
                if (lendRow.length > 0) {
                    await db.execute("UPDATE EQUIPMENT SET status = 'Available' WHERE equipment_id = ?", [lendRow[0].equipment_id]);
                }
            }
        } else if (log.action_type === 'REJECT' || log.action_type === 'CANCEL') {
            const pk = getPK(log.table_name);
            await db.execute(`UPDATE ${log.table_name} SET status = 'Pending' WHERE ${pk} = ?`, [log.record_id]);
        } else if (log.action_type === 'RETURN') {
            const pk = getPK(log.table_name);
            const oldVal = JSON.parse(log.old_value || '{}');
            await db.execute(
                `UPDATE ${log.table_name} SET status = 'Approved', returned_datetime = NULL WHERE ${pk} = ?`,
                [log.record_id]
            );
            const [lendRow] = await db.execute("SELECT equipment_id FROM LENDING WHERE lending_id = ?", [log.record_id]);
            if (lendRow.length > 0) {
                await db.execute("UPDATE EQUIPMENT SET status = 'Borrowed' WHERE equipment_id = ?", [lendRow[0].equipment_id]);
            }
        }

        await db.execute(
            "UPDATE AUDIT_LOG SET is_undone = TRUE, undo_action_id = ? WHERE audit_id = ?",
            [undoActionId, audit_id]
        );

        await logAudit({
            userId: req.user.id, username: req.user.name || 'Admin', role: 'admin',
            tableName: log.table_name, recordId: log.record_id, actionType: 'UNDO',
            oldValue: log.new_value, newValue: log.old_value,
            actionId: undoActionId
        });

        res.json({ success: true, message: 'Action undone successfully.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to undo action: ' + err.message });
    }
};

// --- REDO ACTION ---
exports.redoAction = async (req, res) => {
    const { audit_id } = req.body;
    if (!audit_id) return res.status(400).json({ error: 'audit_id is required.' });

    try {
        const [rows] = await db.execute("SELECT * FROM AUDIT_LOG WHERE audit_id = ?", [audit_id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Audit log entry not found.' });

        const log = rows[0];
        if (!log.is_undone) return res.status(400).json({ error: 'Action has not been undone. Nothing to redo.' });

        const redoActionId = generateActionId();
        const pk = getPK(log.table_name);

        if (log.action_type === 'INSERT') {
            const newVal = JSON.parse(log.new_value || '{}');
            const cols = Object.keys(newVal).filter(k => k !== 'checkin_token');
            const vals = cols.map(k => newVal[k]);
            const placeholders = cols.map(() => '?').join(', ');
            const colNames = cols.join(', ');
            const insertToken = crypto.randomUUID();
            await db.execute(
                `INSERT INTO ${log.table_name} (${colNames}, checkin_token) VALUES (${placeholders}, ?)`,
                [...vals, insertToken]
            );
        } else if (log.action_type === 'DELETE') {
            const newVal = JSON.parse(log.new_value || '{}');
            await restoreDeletedRow(log.table_name, newVal);
        } else if (log.action_type === 'UPDATE' || log.action_type === 'STATUS_CHANGE') {
            const newVal = JSON.parse(log.new_value || '{}');
            await db.execute(
                `UPDATE ${log.table_name} SET ${Object.keys(newVal).map(k => `${k} = ?`).join(', ')} WHERE ${pk} = ?`,
                [...Object.values(newVal), log.record_id]
            );
        } else if (log.action_type === 'APPROVE') {
            await db.execute(`UPDATE ${log.table_name} SET status = 'Approved' WHERE ${pk} = ?`, [log.record_id]);
            if (log.table_name === 'BOOKINGS') {
                await db.execute(
                    "INSERT INTO APPROVALS (admin_id, request_type, request_id, status, comments) VALUES (?, 'Booking', ?, 'Approved', 'Restored by redo')",
                    [req.user.id, log.record_id]
                );
            } else if (log.table_name === 'LENDING') {
                await db.execute(
                    "INSERT INTO APPROVALS (admin_id, request_type, request_id, status, comments) VALUES (?, 'Lending', ?, 'Approved', 'Restored by redo')",
                    [req.user.id, log.record_id]
                );
                const [lendRow] = await db.execute("SELECT equipment_id FROM LENDING WHERE lending_id = ?", [log.record_id]);
                if (lendRow.length > 0) {
                    await db.execute("UPDATE EQUIPMENT SET status = 'Borrowed' WHERE equipment_id = ?", [lendRow[0].equipment_id]);
                }
            }
        } else if (log.action_type === 'REJECT' || log.action_type === 'CANCEL') {
            await db.execute(`UPDATE ${log.table_name} SET status = 'Rejected' WHERE ${pk} = ?`, [log.record_id]);
        } else if (log.action_type === 'RETURN') {
            await db.execute(
                `UPDATE ${log.table_name} SET status = 'Returned', returned_datetime = NOW() WHERE ${pk} = ?`,
                [log.record_id]
            );
            const [lendRow] = await db.execute("SELECT equipment_id FROM LENDING WHERE lending_id = ?", [log.record_id]);
            if (lendRow.length > 0) {
                await db.execute("UPDATE EQUIPMENT SET status = 'Available' WHERE equipment_id = ?", [lendRow[0].equipment_id]);
            }
        }

        await db.execute(
            "UPDATE AUDIT_LOG SET is_undone = FALSE WHERE audit_id = ?",
            [audit_id]
        );

        await logAudit({
            userId: req.user.id, username: req.user.name || 'Admin', role: 'admin',
            tableName: log.table_name, recordId: log.record_id, actionType: 'REDO',
            oldValue: log.old_value, newValue: log.new_value,
            actionId: redoActionId
        });

        res.json({ success: true, message: 'Action redone successfully.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to redo action: ' + err.message });
    }
};

function getPK(tableName) {
    const map = {
        'BOOKINGS': 'booking_id',
        'LENDING': 'lending_id',
        'RESOURCES': 'resource_id',
        'EQUIPMENT': 'equipment_id',
        'USERS': 'user_id',
        'APPROVALS': 'approval_id',
        'PENALTIES': 'penalty_id',
        'WAITLIST': 'waitlist_id'
    };
    return map[tableName] || tableName.toLowerCase() + '_id';
}

async function restoreDeletedRow(tableName, data) {
    const pk = getPK(tableName);
    const cols = Object.keys(data).filter(k => k !== pk && k !== 'checkin_token');
    const vals = cols.map(k => data[k]);
    const placeholders = cols.map(() => '?').join(', ');
    const colNames = cols.join(', ');
    await db.execute(
        `INSERT INTO ${tableName} (${colNames}) VALUES (${placeholders})`,
        vals
    );
}

// --- LOW-RATED RESOURCES ---
exports.getLowRatedResources = async (req, res) => {
    const threshold = parseFloat(req.query.threshold) || 3;
    try {
        const [resources] = await db.execute(
            `SELECT r.resource_id, r.name AS item_name, 'Resource' AS item_type,
                    COALESCE(AVG(rat.rating), 0) AS avgRating,
                    COUNT(rat.rating_id) AS totalRatings
             FROM RESOURCES r
             LEFT JOIN RATINGS rat ON rat.resource_id = r.resource_id
             GROUP BY r.resource_id
             HAVING avgRating < ? AND totalRatings > 0
             ORDER BY avgRating ASC`,
            [threshold]
        );
        const [equipment] = await db.execute(
            `SELECT e.equipment_id AS resource_id, e.name AS item_name, 'Equipment' AS item_type,
                    COALESCE(AVG(rat.rating), 0) AS avgRating,
                    COUNT(rat.rating_id) AS totalRatings
             FROM EQUIPMENT e
             LEFT JOIN RATINGS rat ON rat.equipment_id = e.equipment_id
             GROUP BY e.equipment_id
             HAVING avgRating < ? AND totalRatings > 0
             ORDER BY avgRating ASC`,
            [threshold]
        );
        const combined = [...resources, ...equipment].map(item => ({
            ...item,
            avgRating: Math.round(parseFloat(item.avgRating) * 10) / 10
        }));
        combined.sort((a, b) => a.avgRating - b.avgRating);
        res.json(combined);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch low-rated resources.' });
    }
};

// --- GLOBAL STATS ---
exports.getGlobalStats = async (req, res) => {
    try {
        const [[{ activeBookings }]] = await db.execute(
            `SELECT COALESCE(COUNT(*), 0) AS activeBookings FROM BOOKINGS
             WHERE status = 'Approved' AND CONCAT(booking_date, ' ', end_time) > NOW()`
        );
        const [[{ pendingRequests }]] = await db.execute(
            `SELECT COALESCE(
              (SELECT COUNT(*) FROM BOOKINGS WHERE status = 'Pending'), 0
            ) + COALESCE(
              (SELECT COUNT(*) FROM LENDING WHERE status = 'Pending'), 0
            ) AS pendingRequests`
        );
        const [[{ equipmentOut }]] = await db.execute(
            "SELECT COALESCE(COUNT(*), 0) AS equipmentOut FROM EQUIPMENT WHERE status = 'Borrowed'"
        );
        const [[{ totalLifetime }]] = await db.execute(
            `SELECT COALESCE(
              (SELECT COUNT(*) FROM BOOKINGS), 0
            ) + COALESCE(
              (SELECT COUNT(*) FROM LENDING), 0
            ) AS totalLifetime`
        );
        res.json({ activeBookings, pendingRequests, equipmentOut, totalLifetime });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch global stats.' });
    }
};

// --- RECENT TIMELINE ---
exports.getRecentTimeline = async (req, res) => {
    const limit = parseInt(req.query.limit) || 10;
    try {
        const [rows] = await db.query(`
            (SELECT 'booking_created' AS event_type, b.created_at AS ts, u.name AS user_name,
                    r.name AS item_name, b.status, NULL AS admin_name,
                    CASE WHEN a.admin_id IS NULL THEN 'Auto-approved' ELSE NULL END AS auto_flag,
                    CONCAT(b.booking_date, ' ', b.end_time) < NOW() AS isExpired
             FROM BOOKINGS b
             JOIN USERS u ON b.user_id = u.user_id
             JOIN RESOURCES r ON b.resource_id = r.resource_id
             LEFT JOIN APPROVALS a ON a.request_id = b.booking_id AND a.request_type = 'Booking')

            UNION ALL

            (SELECT 'lending_created' AS event_type, l.created_at, u.name,
                    e.name, l.status, NULL,
                    CASE WHEN a.admin_id IS NULL THEN 'Auto-approved' ELSE NULL END,
                    CONCAT(l.lending_date, ' ', l.end_time) < NOW() AS isExpired
             FROM LENDING l
             JOIN USERS u ON l.user_id = u.user_id
             JOIN EQUIPMENT e ON l.equipment_id = e.equipment_id
             LEFT JOIN APPROVALS a ON a.request_id = l.lending_id AND a.request_type = 'Lending')

            UNION ALL

            (SELECT 'approval' AS event_type, a.created_at, u.name,
                    CONCAT(a.request_type, ' #', a.request_id), a.status, adm.name, NULL, FALSE
             FROM APPROVALS a
             JOIN USERS u ON u.user_id = a.admin_id
             LEFT JOIN USERS adm ON adm.user_id = a.admin_id)

            ORDER BY ts DESC LIMIT ${limit}
        `);
        res.json(rows);
    } catch (err) {
        console.error('getRecentTimeline error:', err);
        res.status(500).json({ error: 'Failed to fetch timeline.', detail: err.message });
    }
};

