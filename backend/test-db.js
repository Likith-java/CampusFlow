const pool = require('./config/db');

async function testConnection() {
  try {
    const connection = await pool.getConnection();
    console.log('Successfully connected to database');
    const [rows] = await connection.query('SELECT 1');
    console.log('Query test successful:', rows);
    connection.release();
    process.exit(0);
  } catch (error) {
    console.error('Database connection failed:', error);
    process.exit(1);
  }
}

testConnection();
