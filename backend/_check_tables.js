const db = require('./config/db');
(async () => {
  try {
    const tables = ['RATINGS', 'NOTIFICATION_LOGS', 'USER_NOTIFICATION_PREFERENCES'];
    for (const t of tables) {
      const [r] = await db.execute(`SHOW TABLES LIKE '${t}'`);
      console.log(`${t}: ${r.length ? 'exists' : 'MISSING'}`);
    }
  } catch (e) {
    console.log('DB err:', e.message);
  }
  process.exit();
})();
