const crypto = require('crypto');
const qrcode = require('qrcode');
const db = require('../config/db');
const { logAudit } = require('../utils/audit');

exports.generateBookingQR = async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await db.execute(
            "SELECT checkin_token FROM BOOKINGS WHERE booking_id = ? AND status = 'Approved'",
            [id]
        );
        if (rows.length === 0) return res.status(404).json({ error: 'Booking not found or not approved.' });
        const token = rows[0].checkin_token;
        const qrData = JSON.stringify({ type: 'booking', id: parseInt(id), token });
        const qrImage = await qrcode.toBuffer(qrData, { type: 'png', width: 300, margin: 2 });
        res.set('Content-Type', 'image/png');
        res.send(qrImage);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to generate QR code.' });
    }
};

exports.generateLendingQR = async (req, res) => {
    const { id } = req.params;
    try {
        const [rows] = await db.execute(
            "SELECT checkin_token FROM LENDING WHERE lending_id = ? AND status = 'Approved'",
            [id]
        );
        if (rows.length === 0) return res.status(404).json({ error: 'Lending not found or not approved.' });
        const token = rows[0].checkin_token;
        const qrData = JSON.stringify({ type: 'lending', id: parseInt(id), token });
        const qrImage = await qrcode.toBuffer(qrData, { type: 'png', width: 300, margin: 2 });
        res.set('Content-Type', 'image/png');
        res.send(qrImage);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to generate QR code.' });
    }
};

exports.checkin = async (req, res) => {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: 'Token is required.' });

    try {
        const [bRows] = await db.execute(
            "SELECT booking_id FROM BOOKINGS WHERE checkin_token = ? AND checked_in = FALSE",
            [token]
        );
        if (bRows.length > 0) {
            await db.execute(
                "UPDATE BOOKINGS SET checked_in = TRUE, checkin_time = NOW() WHERE booking_id = ?",
                [bRows[0].booking_id]
            );
            return res.json({ message: 'Check-in successful.', type: 'booking', id: bRows[0].booking_id });
        }

        const [lRows] = await db.execute(
            "SELECT lending_id FROM LENDING WHERE checkin_token = ? AND checked_in = FALSE",
            [token]
        );
        if (lRows.length > 0) {
            await db.execute(
                "UPDATE LENDING SET checked_in = TRUE, checkin_time = NOW() WHERE lending_id = ?",
                [lRows[0].lending_id]
            );
            return res.json({ message: 'Check-in successful.', type: 'lending', id: lRows[0].lending_id });
        }

        const [alreadyChecked] = await db.execute(
            `SELECT booking_id AS id FROM BOOKINGS WHERE checkin_token = ? AND checked_in = TRUE
             UNION SELECT lending_id FROM LENDING WHERE checkin_token = ? AND checked_in = TRUE`,
            [token, token]
        );
        if (alreadyChecked.length > 0) {
            return res.status(409).json({ error: 'Already checked in.' });
        }

        res.status(404).json({ error: 'Invalid token.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Check-in failed.' });
    }
};

exports.checkout = async (req, res) => {
    const { token } = req.body;
    if (!token) return res.status(400).json({ error: 'Token is required.' });

    try {
        const [rows] = await db.execute(
            "SELECT l.lending_id, l.equipment_id FROM LENDING l WHERE l.checkin_token = ? AND l.checked_in = TRUE AND l.checked_out = FALSE",
            [token]
        );
        if (rows.length === 0) {
            return res.status(404).json({ error: 'No checked-in lending found with this token, or already checked out.' });
        }

        await db.execute(
            "UPDATE LENDING SET checked_out = TRUE, checkout_time = NOW(), status = 'Returned', returned_datetime = NOW() WHERE lending_id = ?",
            [rows[0].lending_id]
        );
        await db.execute(
            "UPDATE EQUIPMENT SET status = 'Available' WHERE equipment_id = ?",
            [rows[0].equipment_id]
        );

        res.json({ message: 'Check-out successful. Equipment returned.', lending_id: rows[0].lending_id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Check-out failed.' });
    }
};
