const db = require('../config/db');

exports.getResources = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT r.*,
                    COALESCE(AVG(rat.rating), 0) AS avgRating,
                    COUNT(rat.rating_id) AS totalRatings
             FROM RESOURCES r
             LEFT JOIN RATINGS rat ON rat.resource_id = r.resource_id
             GROUP BY r.resource_id
             ORDER BY r.name`
        );
        res.json(rows.map(r => ({ ...r, avgRating: Math.round(parseFloat(r.avgRating) * 10) / 10 })));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch resources.' });
    }
};

exports.getAvailableResources = async (req, res) => {
    const { date, start_time, end_time } = req.query;

    if (!date || !start_time || !end_time) {
        return res.status(400).json({ error: 'date, start_time, and end_time are required.' });
    }

    try {
        const [bookedIds] = await db.execute(
            `SELECT DISTINCT resource_id FROM BOOKINGS
             WHERE booking_date = ?
               AND status IN ('Approved', 'Pending')
               AND CONCAT(booking_date, ' ', end_time) > NOW()
               AND (start_time < ? AND end_time > ?)`,
            [date, end_time, start_time]
        );

        const bookedIdSet = new Set(bookedIds.map(r => r.resource_id));

        const [allResources] = await db.query("SELECT * FROM RESOURCES ORDER BY name");

        const available = allResources.map(r => ({
            ...r,
            isAvailable: !bookedIdSet.has(r.resource_id)
        }));

        res.json(available);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to check availability.' });
    }
};
