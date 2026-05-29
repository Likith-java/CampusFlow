const db = require('./config/db');
(async () => {
  try {
    const [rows] = await db.query("SELECT TABLE_NAME FROM information_schema.TABLES WHERE TABLE_SCHEMA = 'campusflow' AND TABLE_NAME = 'AUDIT_LOG'");
    console.log('AUDIT_LOG table exists:', rows.length > 0);
    if (rows.length === 0) {
      console.log('TABLE DOES NOT EXIST - run migration: mysql -u root -p campusflow < database/migration_audit_log.sql');
    } else {
      const [count] = await db.query('SELECT COUNT(*) AS cnt FROM AUDIT_LOG');
      console.log('Rows in AUDIT_LOG:', count[0].cnt);
    }
  } catch (e) {
    console.log('Error:', e.message);
  }
  process.exit(0);
})();
