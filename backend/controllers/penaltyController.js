const db = require('../config/db');
const { logAudit } = require('../utils/audit');

exports.getMyPenalties = async (req, res) => {
  const user_id = req.user.id;
  try {
    const [rows] = await db.execute(
      `SELECT p.*, l.equipment_id, e.name AS equipment_name
       FROM PENALTIES p
       JOIN LENDING l ON p.lending_id = l.lending_id
       JOIN EQUIPMENT e ON l.equipment_id = e.equipment_id
       WHERE p.user_id = ?
       ORDER BY p.created_at DESC`,
      [user_id]
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch penalties.' });
  }
};

exports.hasActivePenalties = async (req, res) => {
  const user_id = req.user.id;
  try {
    const [rows] = await db.execute(
      "SELECT COUNT(*) AS count FROM PENALTIES WHERE user_id = ? AND status = 'Active'",
      [user_id]
    );
    res.json({ hasActivePenalties: rows[0].count > 0, count: rows[0].count });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to check penalties.' });
  }
};

exports.waivePenalty = async (req, res) => {
  const { id } = req.params;
  try {
    const [rows] = await db.execute("SELECT * FROM PENALTIES WHERE penalty_id = ?", [id]);
    if (rows.length === 0) return res.status(404).json({ error: 'Penalty not found.' });

    await db.execute("UPDATE PENALTIES SET status = 'Waived' WHERE penalty_id = ?", [id]);

    await logAudit({
      userId: req.user.id, username: req.user.name || 'Admin', role: 'admin',
      tableName: 'PENALTIES', recordId: id, actionType: 'STATUS_CHANGE',
      fieldName: 'status', oldValue: { status: rows[0].status }, newValue: { status: 'Waived' }
    });

    res.json({ message: 'Penalty waived.' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to waive penalty.' });
  }
};

exports.getAllPenalties = async (req, res) => {
  try {
    const [rows] = await db.execute(
      `SELECT p.*, u.name AS user_name, u.email AS user_email, e.name AS equipment_name
       FROM PENALTIES p
       JOIN USERS u ON p.user_id = u.user_id
       JOIN LENDING l ON p.lending_id = l.lending_id
       JOIN EQUIPMENT e ON l.equipment_id = e.equipment_id
       ORDER BY p.created_at DESC`
    );
    res.json(rows);
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: 'Failed to fetch penalties.' });
  }
};