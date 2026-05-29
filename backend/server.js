require('dotenv').config();
const express = require('express');
const cors = require('cors');

const authRoutes = require('./routes/authRoutes');
const resourceRoutes = require('./routes/resourceRoutes');
const bookingRoutes = require('./routes/bookingRoutes');
const equipmentRoutes = require('./routes/equipmentRoutes');
const lendingRoutes = require('./routes/lendingRoutes');
const adminRoutes = require('./routes/adminRoutes');
const checkinRoutes = require('./routes/checkinRoutes');
const waitlistRoutes = require('./routes/waitlistRoutes');
const suggestionRoutes = require('./routes/suggestionRoutes');
const penaltyRoutes = require('./routes/penaltyRoutes');
const ratingRoutes = require('./routes/ratingRoutes');
const notificationRoutes = require('./routes/notificationRoutes');

const app = express();
const PORT = process.env.PORT || 5000;

// Direct import of admin controller for fallback routes
const { getGlobalStats, getRecentTimeline } = require('./controllers/adminController');
const { verifyToken } = require('./middleware/auth');
const { checkRole } = require('./middleware/roleCheck');
const adminOnly = [verifyToken, checkRole('admin')];

app.use(cors({ origin: 'http://localhost:5173', credentials: true }));
app.use(express.json());

app.use('/api/auth', authRoutes);
app.use('/api/resources', resourceRoutes);
app.use('/api/bookings', bookingRoutes);
app.use('/api/equipment', equipmentRoutes);
app.use('/api/lending', lendingRoutes);
app.use('/api/admin', adminRoutes);
// Fallback direct routes (bypasses any adminRoutes module caching issues)
app.get('/api/admin/global-stats', ...adminOnly, getGlobalStats);
app.get('/api/admin/recent-timeline', ...adminOnly, getRecentTimeline);
app.use('/api/qr', checkinRoutes);
app.use('/api/waitlist', waitlistRoutes);
app.use('/api/suggestions', suggestionRoutes);
app.use('/api/penalties', penaltyRoutes);
app.use('/api/ratings', ratingRoutes);
app.use('/api/notifications', notificationRoutes);

app.get('/api/health', (req, res) => res.json({ status: 'ok', timestamp: new Date() }));

app.use((err, req, res, next) => {
    console.error(err.stack);
    res.status(500).json({ error: 'Internal server error' });
});

app.listen(PORT, () => {
    console.log(`🚀 CampusFlow server running on http://localhost:${PORT}`);
});

const { startOverdueJob } = require('./cron/overdueJob');
startOverdueJob();

const { startDueReminderJob } = require('./jobs/dueReminders');
startDueReminderJob();
