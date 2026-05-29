const db = require('../config/db');

exports.submitRating = async (req, res) => {
    const { resource_id, equipment_id, rating, comment } = req.body;
    const user_id = req.user.id;

    if (!rating || rating < 1 || rating > 5) {
        return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
    }

    if (!resource_id && !equipment_id) {
        return res.status(400).json({ error: 'resource_id or equipment_id is required.' });
    }

    if (resource_id && equipment_id) {
        return res.status(400).json({ error: 'Provide either resource_id or equipment_id, not both.' });
    }

    try {
        if (resource_id) {
            const [existing] = await db.execute(
                'SELECT rating_id FROM RATINGS WHERE user_id = ? AND resource_id = ?',
                [user_id, resource_id]
            );
            if (existing.length > 0) {
                await db.execute(
                    'UPDATE RATINGS SET rating = ?, comment = ? WHERE rating_id = ?',
                    [rating, comment || null, existing[0].rating_id]
                );
                return res.json({ success: true, rating_id: existing[0].rating_id, updated: true });
            }
            const [result] = await db.execute(
                'INSERT INTO RATINGS (user_id, resource_id, rating, comment) VALUES (?, ?, ?, ?)',
                [user_id, resource_id, rating, comment || null]
            );
            res.status(201).json({ success: true, rating_id: result.insertId, updated: false });
        } else {
            const [existing] = await db.execute(
                'SELECT rating_id FROM RATINGS WHERE user_id = ? AND equipment_id = ?',
                [user_id, equipment_id]
            );
            if (existing.length > 0) {
                await db.execute(
                    'UPDATE RATINGS SET rating = ?, comment = ? WHERE rating_id = ?',
                    [rating, comment || null, existing[0].rating_id]
                );
                return res.json({ success: true, rating_id: existing[0].rating_id, updated: true });
            }
            const [result] = await db.execute(
                'INSERT INTO RATINGS (user_id, equipment_id, rating, comment) VALUES (?, ?, ?, ?)',
                [user_id, equipment_id, rating, comment || null]
            );
            res.status(201).json({ success: true, rating_id: result.insertId, updated: false });
        }
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to submit rating.' });
    }
};

exports.getRating = async (req, res) => {
    const { type, id } = req.params;
    const user_id = req.user.id;

    if (type !== 'resource' && type !== 'equipment') {
        return res.status(400).json({ error: 'Type must be resource or equipment.' });
    }

    try {
        let averageRating = 0, totalRatings = 0, userRating = null, userComment = null;

        if (type === 'resource') {
            const [[stats]] = await db.execute(
                'SELECT COALESCE(AVG(rating), 0) AS avgRating, COUNT(*) AS totalRatings FROM RATINGS WHERE resource_id = ?',
                [id]
            );
            averageRating = Math.round(stats.avgRating * 10) / 10;
            totalRatings = stats.totalRatings;

            const [userRows] = await db.execute(
                'SELECT rating, comment FROM RATINGS WHERE user_id = ? AND resource_id = ?',
                [user_id, id]
            );
            if (userRows.length > 0) {
                userRating = userRows[0].rating;
                userComment = userRows[0].comment;
            }
        } else {
            const [[stats]] = await db.execute(
                'SELECT COALESCE(AVG(rating), 0) AS avgRating, COUNT(*) AS totalRatings FROM RATINGS WHERE equipment_id = ?',
                [id]
            );
            averageRating = Math.round(stats.avgRating * 10) / 10;
            totalRatings = stats.totalRatings;

            const [userRows] = await db.execute(
                'SELECT rating, comment FROM RATINGS WHERE user_id = ? AND equipment_id = ?',
                [user_id, id]
            );
            if (userRows.length > 0) {
                userRating = userRows[0].rating;
                userComment = userRows[0].comment;
            }
        }

        res.json({ averageRating, totalRatings, userRating, userComment });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch rating.' });
    }
};

exports.getUserRatings = async (req, res) => {
    const user_id = req.user.id;

    try {
        const [rows] = await db.execute(
            `SELECT r.*,
                    COALESCE(res.name, eq.name) AS item_name,
                    CASE WHEN r.resource_id IS NOT NULL THEN 'Resource' ELSE 'Equipment' END AS item_type
             FROM RATINGS r
             LEFT JOIN RESOURCES res ON r.resource_id = res.resource_id
             LEFT JOIN EQUIPMENT eq ON r.equipment_id = eq.equipment_id
             WHERE r.user_id = ?
             ORDER BY r.updated_at DESC`,
            [user_id]
        );
        res.json(rows);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch your ratings.' });
    }
};

exports.deleteRating = async (req, res) => {
    const { id } = req.params;
    const user_id = req.user.id;
    const isAdmin = req.user.role === 'admin';

    try {
        const [rows] = await db.execute('SELECT * FROM RATINGS WHERE rating_id = ?', [id]);
        if (rows.length === 0) return res.status(404).json({ error: 'Rating not found.' });

        if (!isAdmin && rows[0].user_id !== user_id) {
            return res.status(403).json({ error: 'Not authorized to delete this rating.' });
        }

        await db.execute('DELETE FROM RATINGS WHERE rating_id = ?', [id]);
        res.json({ success: true, message: 'Rating deleted.' });
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to delete rating.' });
    }
};
