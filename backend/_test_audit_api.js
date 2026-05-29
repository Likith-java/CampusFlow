const http = require('http');
const db = require('./config/db');

(async () => {
  // Get an admin token first
  try {
    const [users] = await db.query("SELECT * FROM USERS WHERE role = 'Admin' LIMIT 1");
    if (users.length === 0) {
      console.log('No admin user found');
      process.exit(1);
    }
    
    // Let's simulate a request to audit-logs endpoint
    const jwt = require('jsonwebtoken');
    const token = jwt.sign(
      { id: users[0].user_id, name: users[0].name, email: users[0].email, role: users[0].role },
      process.env.JWT_SECRET || 'secret',
      { expiresIn: '1h' }
    );
    
    console.log('Admin user:', users[0].name, users[0].email);
    console.log('Token:', token.substring(0, 30) + '...');
    
    const options = {
      hostname: 'localhost',
      port: 5000,
      path: '/api/admin/audit-logs',
      method: 'GET',
      headers: { 'Authorization': 'Bearer ' + token }
    };
    
    const req = http.request(options, res => {
      console.log('Status:', res.statusCode);
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        console.log('Response body:', data.substring(0, 500));
        process.exit(0);
      });
    });
    req.on('error', e => {
      console.log('Request error:', e.message);
      process.exit(1);
    });
    req.end();
  } catch (e) {
    console.log('Error:', e.message);
    process.exit(1);
  }
})();
