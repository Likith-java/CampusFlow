const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

exports.login = async (req, res) => {
    const { email, password } = req.body;

    if (!email || !password) {
        return res.status(400).json({ error: 'Email and password are required.' });
    }

    try {
        const [rows] = await db.execute(
            'SELECT * FROM USERS WHERE email = ?',
            [email]
        );

        if (rows.length === 0) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }

        const user = rows[0];
        const isMatch = await bcrypt.compare(password, user.password);

        if (!isMatch) {
            return res.status(401).json({ error: 'Invalid email or password.' });
        }

        const token = jwt.sign(
            {
                id: user.user_id,
                email: user.email,
                name: user.name,
                role: user.role
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.json({
            token,
            user: {
                id: user.user_id,
                name: user.name,
                email: user.email,
                role: user.role
            }
        });
    } catch (err) {
        console.error('Login error:', err);
        res.status(500).json({ error: 'Server error during login.' });
    }
};

exports.register = async (req, res) => {
    const { name, email, password, role } = req.body;

    if (!name || !email || !password) {
        return res.status(400).json({ error: 'Name, email, and password are required.' });
    }

    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(email)) {
        return res.status(400).json({ error: 'Invalid email format.' });
    }

    const passwordRegex = /^(?=.*[A-Za-z])(?=.*\d)(?=.*[!@#$%^&*()_+\-=\[\]{}|;:,.<>?/~])[A-Za-z\d!@#$%^&*()_+\-=\[\]{}|;:,.<>?/~]{6,8}$/;
    if (!passwordRegex.test(password)) {
        return res.status(400).json({
            error: 'Password must be 6-8 characters with at least one letter, one digit, one special character (!@#$%^&*()_+-=[]{}|;:,.<>?/~), and no spaces.'
        });
    }

    const validRoles = ['Admin', 'Faculty', 'Student Coordinator'];
    const userRole = role || 'Student Coordinator';
    if (!validRoles.includes(userRole)) {
        return res.status(400).json({ error: 'Invalid role. Must be Admin, Faculty, or Student Coordinator.' });
    }

    try {
        const [existing] = await db.execute(
            'SELECT user_id FROM USERS WHERE email = ?',
            [email]
        );

        if (existing.length > 0) {
            return res.status(400).json({ error: 'Email already registered.' });
        }

        const salt = await bcrypt.genSalt(10);
        const hashedPassword = await bcrypt.hash(password, salt);

        const [result] = await db.execute(
            'INSERT INTO USERS (name, email, password, role, created_at) VALUES (?, ?, ?, ?, NOW())',
            [name, email, hashedPassword, userRole]
        );

        const token = jwt.sign(
            {
                id: result.insertId,
                email,
                name,
                role: userRole
            },
            process.env.JWT_SECRET,
            { expiresIn: '24h' }
        );

        res.status(201).json({
            token,
            user: {
                id: result.insertId,
                name,
                email,
                role: userRole
            }
        });
    } catch (err) {
        console.error('Registration error:', err);
        res.status(500).json({ error: 'Server error during registration.' });
    }
};

exports.getMe = async (req, res) => {
    try {
        const [rows] = await db.execute(
            'SELECT user_id, name, email, role, created_at FROM USERS WHERE user_id = ?',
            [req.user.id]
        );
        if (rows.length === 0) {
            return res.status(404).json({ error: 'User not found.' });
        }
        res.json(rows[0]);
    } catch (err) {
        console.error(err);
        res.status(500).json({ error: 'Server error.' });
    }
};
