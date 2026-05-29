const express = require('express');
const router = express.Router();
const {
    getPendingBookings, approveBooking, rejectBooking,
    getPendingLendings, approveLending, rejectLending,
    getAnalytics, getAllBookings, getAllLendings,
    addResource, addEquipment,
    updateResourceStatus, updateEquipmentStatus,
    getAutoApproved, getAutoApprovedBookings, getAutoApprovedLendings,
    getAuditLogs, undoAction, redoAction,
    getGlobalStats, getRecentTimeline,
    getLowRatedResources
} = require('../controllers/adminController');
const { verifyToken } = require('../middleware/auth');
const { checkRole } = require('../middleware/roleCheck');

const adminOnly = [verifyToken, checkRole('admin')];

router.get('/pending-bookings', ...adminOnly, getPendingBookings);
router.put('/bookings/:id/approve', ...adminOnly, approveBooking);
router.put('/bookings/:id/reject', ...adminOnly, rejectBooking);

router.get('/pending-lending', ...adminOnly, getPendingLendings);
router.put('/lending/:id/approve', ...adminOnly, approveLending);
router.put('/lending/:id/reject', ...adminOnly, rejectLending);

router.post('/resources', ...adminOnly, addResource);
router.post('/equipment', ...adminOnly, addEquipment);

router.get('/analytics/stats', ...adminOnly, getAnalytics);
router.get('/auto-approved/bookings', ...adminOnly, getAutoApprovedBookings);
router.get('/auto-approved/lendings', ...adminOnly, getAutoApprovedLendings);
router.get('/auto-approved', ...adminOnly, getAutoApproved);
router.get('/all-bookings', ...adminOnly, getAllBookings);
router.get('/all-lendings', ...adminOnly, getAllLendings);

router.patch('/resources/:id/status', ...adminOnly, updateResourceStatus);
router.patch('/equipment/:id/status', ...adminOnly, updateEquipmentStatus);

router.get('/global-stats', ...adminOnly, getGlobalStats);
router.get('/recent-timeline', ...adminOnly, getRecentTimeline);

router.get('/low-rated-resources', ...adminOnly, getLowRatedResources);

// --- AUDIT LOG & UNDO/REDO ---
router.get('/audit-logs', ...adminOnly, getAuditLogs);
router.post('/undo', ...adminOnly, undoAction);
router.post('/redo', ...adminOnly, redoAction);

module.exports = router;
