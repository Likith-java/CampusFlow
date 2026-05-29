const db = require('../config/db');

exports.getEquipment = async (req, res) => {
    try {
        const [rows] = await db.query(
            `SELECT e.*,
                    COALESCE(AVG(rat.rating), 0) AS avgRating,
                    COUNT(rat.rating_id) AS totalRatings
             FROM EQUIPMENT e
             LEFT JOIN RATINGS rat ON rat.equipment_id = e.equipment_id
             GROUP BY e.equipment_id
             ORDER BY e.name`
        );
        res.json(rows.map(e => ({ ...e, avgRating: Math.round(parseFloat(e.avgRating) * 10) / 10 })));
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Failed to fetch equipment.' });
    }
};
