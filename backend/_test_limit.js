const db = require('./config/db');
(async () => {
  try {
    const [rows] = await db.execute("SELECT * FROM AUDIT_LOG WHERE 1=1 ORDER BY action_timestamp DESC LIMIT ? OFFSET ?", [50, 0]);
    console.log('Success with execute():', rows.length, 'rows');
  } catch (e) {
    console.log('execute() error:', e.message);
    // Try with query()
    try {
      const [rows2] = await db.query("SELECT * FROM AUDIT_LOG WHERE 1=1 ORDER BY action_timestamp DESC LIMIT ? OFFSET ?", [50, 0]);
      console.log('Success with query():', rows2.length, 'rows');
    } catch (e2) {
      console.log('query() error:', e2.message);
    }
  }
  process.exit(0);
})();
