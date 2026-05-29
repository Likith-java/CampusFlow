import React, { useState, useEffect } from 'react';
import {
  CheckCircle,
  XCircle,
  Calendar,
  Package,
  User,
  Clock,
  RefreshCw,
  FileText,
  ShieldCheck,
  Search,
  ChevronRight,
  Send,
  X,
  Plus,
  Building2,
  Monitor,
  Loader2,
  Zap,
  Sparkles,
  AlertCircle,
  History,
  RotateCcw,
  Redo2,
  Eye,
  Activity,
  ChevronDown,
  ChevronUp,
  BookOpen,
  Wrench,
  BarChart3
} from 'lucide-react';
import { adminApi, resourceApi, equipmentApi, penaltyApi } from '../services/api';
import { Button } from '../components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useRefresh } from '../context/RefreshContext';
import StarRating from '../components/ui/StarRating';

const AdminPanel: React.FC = () => {
  const { refreshResources, refreshEquipment, refreshUserRequests, adminRefreshKey, refreshAdmin } = useRefresh();
  const [tab, setTab] = useState<'pending' | 'resources-equipment' | 'audit-log' | 'timeline' | 'ratings'>('pending');
  const [pendingBookings, setPendingBookings] = useState<any[]>([]);
  const [pendingLendings, setPendingLendings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [rejectModal, setRejectModal] = useState<{ type: string; id: number } | null>(null);
  const [rejectReason, setRejectReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Global stats
  const [globalStats, setGlobalStats] = useState({ activeBookings: 0, pendingRequests: 0, equipmentOut: 0, totalLifetime: 0 });
  const [statsLoading, setStatsLoading] = useState(false);

  // Timeline
  const [timeline, setTimeline] = useState<any[]>([]);
  const [timelineLoading, setTimelineLoading] = useState(false);

  // Add Resource form
  const [resourceForm, setResourceForm] = useState({ name: '', type: 'Lab', capacity: '', description: '', status: 'active' });
  const [resourceSubmitting, setResourceSubmitting] = useState(false);

  // Add Equipment form
  const [equipmentForm, setEquipmentForm] = useState({ name: '', type: 'Laptop', status: 'Available', image_url: '' });
  const [equipmentSubmitting, setEquipmentSubmitting] = useState(false);

  // Resource & Equipment management
  const [resources, setResources] = useState<any[]>([]);
  const [equipment, setEquipment] = useState<any[]>([]);
  const [resourcesLoading, setResourcesLoading] = useState(false);
  const [equipmentLoading, setEquipmentLoading] = useState(false);
  const [updatingResourceId, setUpdatingResourceId] = useState<number | null>(null);
  const [updatingEquipmentId, setUpdatingEquipmentId] = useState<number | null>(null);
  const [resourceSelectedStatus, setResourceSelectedStatus] = useState<Record<number, string>>({});
  const [equipmentSelectedStatus, setEquipmentSelectedStatus] = useState<Record<number, string>>({});
  const [showAddResource, setShowAddResource] = useState(false);
  const [showAddEquipment, setShowAddEquipment] = useState(false);

  // Penalties
  const [penalties, setPenalties] = useState<any[]>([]);
  const [penaltiesLoading, setPenaltiesLoading] = useState(false);

  // Low-rated resources
  const [lowRated, setLowRated] = useState<any[]>([]);
  const [lowRatedLoading, setLowRatedLoading] = useState(false);

  // Audit Log state
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [auditLogsTotal, setAuditLogsTotal] = useState(0);
  const [auditLogsLoading, setAuditLogsLoading] = useState(false);
  const [auditLogPage, setAuditLogPage] = useState(0);
  const [auditLogLimit] = useState(50);
  const [undoingId, setUndoingId] = useState<number | null>(null);
  const [redoingId, setRedoingId] = useState<number | null>(null);

  const fetchLowRated = async () => {
    setLowRatedLoading(true);
    try {
      const res = await adminApi.getLowRatedResources();
      setLowRated(res.data);
    } catch {
      toast.error('Failed to fetch underperforming resources');
    } finally {
      setLowRatedLoading(false);
    }
  };

  const fetchGlobalStats = async () => {
    setStatsLoading(true);
    try {
      const res = await adminApi.getGlobalStats();
      setGlobalStats(res.data);
    } catch {
      // silent fail
    } finally {
      setStatsLoading(false);
    }
  };

  const fetchTimeline = async () => {
    setTimelineLoading(true);
    try {
      const res = await adminApi.getRecentTimeline(10);
      setTimeline(res.data);
    } catch (err: any) {
      console.error('Timeline fetch error:', err.response?.data || err.message);
      toast.error(err.response?.data?.detail || err.response?.data?.error || 'Failed to load timeline');
    } finally {
      setTimelineLoading(false);
    }
  };

  const fetchPending = async () => {
    try {
      const [bRes, lRes] = await Promise.all([adminApi.getPendingBookings(), adminApi.getPendingLendings()]);
      setPendingBookings(bRes.data);
      setPendingLendings(lRes.data);
    } catch {
      toast.error('Admin sync failed');
    }
  };

  const fetchAuditLogs = async (page = 0) => {
    setAuditLogsLoading(true);
    try {
      const res = await adminApi.getAuditLogs({ limit: auditLogLimit, offset: page * auditLogLimit });
      setAuditLogs(res.data.logs);
      setAuditLogsTotal(res.data.total);
      setAuditLogPage(page);
    } catch {
      toast.error('Failed to load audit logs');
    } finally {
      setAuditLogsLoading(false);
    }
  };

  const handleUndo = async (auditId: number) => {
    setUndoingId(auditId);
    try {
      await adminApi.undoAction(auditId);
      toast.success('Action undone successfully');
      fetchAuditLogs(auditLogPage);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Undo failed');
    } finally {
      setUndoingId(null);
    }
  };

  const handleRedo = async (auditId: number) => {
    setRedoingId(auditId);
    try {
      await adminApi.redoAction(auditId);
      toast.success('Action redone successfully');
      fetchAuditLogs(auditLogPage);
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Redo failed');
    } finally {
      setRedoingId(null);
    }
  };

  const fetchAll = async () => {
    setLoading(true);
    await Promise.all([fetchPending(), fetchGlobalStats(), fetchTimeline()]);
    setLoading(false);
  };

  const handleManualRefresh = async () => {
    setRefreshing(true);
    await Promise.all([fetchPending(), fetchGlobalStats(), fetchTimeline()]);
    setRefreshing(false);
    toast.success('Dashboard refreshed');
  };

  useEffect(() => { fetchAll(); }, [adminRefreshKey]);

  useEffect(() => {
    const interval = setInterval(() => {
      fetchPending();
      fetchGlobalStats();
      fetchTimeline();
    }, 30000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if (tab === 'resources-equipment') {
      setResourcesLoading(true);
      Promise.all([
        resourceApi.getAll(),
        equipmentApi.getAll()
      ])
        .then(([rRes, eRes]) => {
          setResources(rRes.data);
          setEquipment(eRes.data);
        })
        .catch(() => toast.error('Failed to load resources/equipment'))
        .finally(() => {
          setResourcesLoading(false);
          setEquipmentLoading(false);
        });
    }
  }, [tab, refreshResources, refreshEquipment, adminRefreshKey]);

  useEffect(() => {
    if (tab === 'audit-log') {
      fetchAuditLogs(0);
    }
  }, [tab, adminRefreshKey]);

  useEffect(() => {
    if (tab === 'timeline') {
      fetchTimeline();
    }
  }, [tab, adminRefreshKey]);

  useEffect(() => {
    if (tab === 'ratings') {
      fetchLowRated();
    }
  }, [tab, adminRefreshKey]);

  const handleUpdateResourceStatus = async (id: number, status: string) => {
    setUpdatingResourceId(id);
    try {
      await adminApi.updateResourceStatus(id, status);
      toast.success('Resource status updated');
      setResources(prev => prev.map(r => r.resource_id === id ? { ...r, status } : r));
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Update failed');
    } finally {
      setUpdatingResourceId(null);
    }
  };

  const handleUpdateEquipmentStatus = async (id: number, status: string) => {
    if (status === 'Borrowed') {
      toast('Only change to \'Borrowed\' if the item is physically checked out.', { icon: '⚠️' });
    }
    setUpdatingEquipmentId(id);
    try {
      await adminApi.updateEquipmentStatus(id, status);
      toast.success('Equipment status updated');
      setEquipment(prev => prev.map(e => e.equipment_id === id ? { ...e, status } : e));
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Update failed');
    } finally {
      setUpdatingEquipmentId(null);
    }
  };

  const handleApprove = async (id: number, type: 'booking' | 'lending') => {
    try {
      if (type === 'booking') await adminApi.approveBooking(id);
      else await adminApi.approveLending(id);
      toast.success('Request approved');
      refreshAdmin();
      refreshUserRequests();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Approval failed');
    }
  };

  const handleReject = async () => {
    if (!rejectModal) return;
    setSubmitting(true);
    try {
      if (rejectModal.type === 'booking') await adminApi.rejectBooking(rejectModal.id, rejectReason);
      else await adminApi.rejectLending(rejectModal.id, rejectReason);
      toast.success('Request declined');
      setRejectModal(null);
      setRejectReason('');
      refreshAdmin();
      refreshUserRequests();
    } catch {
      toast.error('Rejection failed');
    } finally {
      setSubmitting(false);
    }
  };

  const handleAddResource = async (e: React.FormEvent) => {
    e.preventDefault();
    setResourceSubmitting(true);
    try {
      await adminApi.addResource({
        ...resourceForm,
        capacity: parseInt(resourceForm.capacity),
      });
      toast.success('Resource added successfully!');
      setResourceForm({ name: '', type: 'Lab', capacity: '', description: '', status: 'active' });
      refreshResources();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to add resource.');
    } finally {
      setResourceSubmitting(false);
    }
  };

  const handleAddEquipment = async (e: React.FormEvent) => {
    e.preventDefault();
    setEquipmentSubmitting(true);
    try {
      await adminApi.addEquipment({
        ...equipmentForm,
        image_url: equipmentForm.image_url || undefined,
      });
      toast.success('Equipment added successfully!');
      setEquipmentForm({ name: '', type: 'Laptop', status: 'Available', image_url: '' });
      refreshEquipment();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to add equipment.');
    } finally {
      setEquipmentSubmitting(false);
    }
  };

  const totalPending = pendingBookings.length + pendingLendings.length;

  const formatAuditDetails = (log: any) => {
    try {
      if (log.field_name) {
        const oldVal = log.old_value ? JSON.parse(log.old_value) : {};
        const newVal = log.new_value ? JSON.parse(log.new_value) : {};
        const oldStr = oldVal[log.field_name] || oldVal.status || '';
        const newStr = newVal[log.field_name] || newVal.status || '';
        return `${log.field_name}: ${oldStr} → ${newStr}`;
      }
      if (log.action_type === 'INSERT' || log.action_type === 'DELETE') {
        return log.action_type === 'INSERT' ? 'Created record' : 'Deleted record';
      }
      if (log.action_type === 'APPROVE' || log.action_type === 'REJECT') {
        const newVal = log.new_value ? JSON.parse(log.new_value) : {};
        return `Status: ${newVal.status || log.action_type}`;
      }
      if (log.action_type === 'CANCEL' || log.action_type === 'RETURN') {
        const newVal = log.new_value ? JSON.parse(log.new_value) : {};
        return `Changed to: ${newVal.status || log.action_type}`;
      }
      if (log.action_type === 'STATUS_CHANGE') {
        const oldVal = log.old_value ? JSON.parse(log.old_value) : {};
        const newVal = log.new_value ? JSON.parse(log.new_value) : {};
        return `${oldVal.status || ''} → ${newVal.status || ''}`;
      }
      if (log.new_value) {
        const nv = JSON.parse(log.new_value);
        const keys = Object.keys(nv).filter(k => k !== 'checkin_token').slice(0, 3);
        return keys.map(k => `${k}: ${nv[k]}`).join(', ');
      }
      return '\u2014';
    } catch {
      return log.new_value || log.old_value || '\u2014';
    }
  };

  const tabs = [
    { id: 'pending', label: 'Pending Approvals', count: totalPending },
    { id: 'resources-equipment', label: 'Resources & Equipment' },
    { id: 'ratings', label: 'Performance' },
    { id: 'audit-log', label: 'Audit Log' },
    { id: 'timeline', label: 'Recent Timeline' },
  ];

  const kpiCards = [
    { label: 'Active Bookings', value: globalStats.activeBookings, icon: BookOpen, color: 'text-emerald-500', bg: 'bg-emerald-500/10' },
    { label: 'Pending Requests', value: globalStats.pendingRequests, icon: Clock, color: 'text-amber-500', bg: 'bg-amber-500/10' },
    { label: 'Equipment Out', value: globalStats.equipmentOut, icon: Package, color: 'text-purple-500', bg: 'bg-purple-500/10' },
    { label: 'Total Lifetime', value: globalStats.totalLifetime, icon: BarChart3, color: 'text-cyan-500', bg: 'bg-cyan-500/10' },
  ];

  return (
    <div className="space-y-8 page-enter">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-center gap-4">
          <div className="h-14 w-14 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500 shadow-xl shadow-amber-500/10">
            <ShieldCheck size={32} />
          </div>
          <div>
            <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Command Center</h1>
            <p className="text-gray-500 dark:text-slate-400">Global queue management and request authorization.</p>
          </div>
        </div>
        <div className="flex items-center gap-3">
          <div className="px-4 py-2 rounded-xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-xs font-bold uppercase tracking-widest text-gray-500 dark:text-slate-400">
            <span className="text-amber-500">{totalPending}</span> Pending Decisions
          </div>
          <Button variant="ghost" onClick={handleManualRefresh} className="rounded-xl p-2.5 text-gray-400 dark:text-slate-500 hover:text-gray-900 dark:hover:text-white hover:bg-gray-100 dark:hover:bg-white/5" title="Refresh dashboard">
            <RefreshCw size={20} className={refreshing ? 'animate-spin' : ''} />
          </Button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
        {kpiCards.map((kpi, i) => (
          <motion.div
            key={kpi.label}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: i * 0.08 }}
            className="glass-card p-5 flex items-center gap-4"
          >
            <div className={`h-12 w-12 rounded-2xl ${kpi.bg} flex items-center justify-center ${kpi.color} shrink-0`}>
              <kpi.icon size={24} />
            </div>
            <div>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500">{kpi.label}</p>
              <p className={`text-2xl font-extrabold ${kpi.color}`}>
                {statsLoading ? <Loader2 size={20} className="animate-spin" /> : kpi.value}
              </p>
            </div>
          </motion.div>
        ))}
      </div>

      {/* Modern Sub-nav */}
      <div className="flex border-b border-white/5 gap-8 overflow-x-auto hide-scrollbar">
        {tabs.map(t => (
          <button
            key={t.id}
            onClick={() => setTab(t.id as any)}
            className={`relative py-4 text-sm font-bold uppercase tracking-widest whitespace-nowrap transition-all
              ${tab === t.id ? 'text-gray-900 dark:text-white' : 'text-gray-400 dark:text-slate-500 hover:text-gray-600 dark:hover:text-slate-300'}`}
          >
            <div className="flex items-center gap-3">
              {t.label}
              {'count' in t && t.count && t.count > 0 && (
                 <span className="h-5 w-5 rounded-full bg-cyan-500 flex items-center justify-center text-[10px] text-white">
                   {t.count}
                 </span>
              )}
            </div>
            {tab === t.id && (
              <motion.div layoutId="adminTab" className="absolute bottom-0 left-0 right-0 h-1 bg-cyan-500 shadow-[0_0_12px_rgba(34,211,238,0.5)]" />
            )}
          </button>
        ))}
      </div>

      {/* Main Content */}
      <AnimatePresence mode="wait">
        {tab === 'pending' ? (
          <motion.div
            key="pending"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-4"
          >
            {loading ? (
              [1, 2, 3].map(i => <div key={i} className="h-32 rounded-3xl bg-white/5 animate-pulse" />)
            ) : totalPending === 0 ? (
              <div className="py-32 text-center glass-card border-dashed border-white/10">
                 <div className="h-20 w-20 rounded-full bg-emerald-500/10 flex items-center justify-center text-emerald-500 mx-auto mb-6">
                   <CheckCircle size={40} />
                 </div>
                 <h3 className="text-xl font-bold text-gray-900 dark:text-white">All Clear</h3>
                 <p className="text-gray-400 dark:text-slate-500 mt-2">There are no pending requests to review.</p>
              </div>
            ) : (
              <>
                {pendingBookings.map((item, i) => (
                  <motion.div
                    key={`booking-${item.booking_id}`}
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: i * 0.05 }}
                    className="glass-card group p-6 flex flex-col lg:flex-row gap-8 lg:items-center border-white/5 hover:border-white/10"
                  >
                    <div className="flex-1 space-y-6">
                       <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                             <span className="badge badge-pending">Venue Pending</span>
                             <span className="text-[10px] font-bold text-gray-400 dark:text-slate-700 uppercase tracking-widest">ID: #{item.booking_id}</span>
                          </div>
                           <div className="flex items-center gap-3 text-gray-400 dark:text-slate-500">
                             <User size={14} />
                             <span className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider">{item.user_name}</span>
                             <span className="text-xs text-gray-400 dark:text-slate-600 hidden sm:block">({item.user_email})</span>
                          </div>
                       </div>

                       <div className="flex flex-col sm:flex-row gap-6 sm:items-center">
                          <div className="h-16 w-16 rounded-2xl bg-white/5 flex items-center justify-center shrink-0">
                             <Calendar size={28} className="text-cyan-400" />
                          </div>
                          <div className="space-y-1">
                             <h3 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">{item.resource_name}</h3>
                             <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500">
                                <span className="flex items-center gap-2"><Calendar size={12}/> {item.booking_date}</span>
                                <span className="flex items-center gap-2"><Clock size={12}/> {item.start_time?.substring(0,5)} \u2013 {item.end_time?.substring(0,5)}</span>
                             </div>
                          </div>
                       </div>

                       <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 flex items-start gap-4">
                          <FileText size={16} className="text-gray-400 dark:text-slate-600 mt-1 shrink-0" />
                          <p className="text-sm text-gray-500 dark:text-slate-400 leading-relaxed italic">"{item.purpose}"</p>
                       </div>
                    </div>

                    <div className="lg:w-48 flex lg:flex-col gap-3 shrink-0">
                       <Button
                         onClick={() => handleApprove(item.booking_id, 'booking')}
                         className="flex-1 lg:h-14 h-12 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold gap-2"
                       >
                         <CheckCircle size={18} /> Approve
                       </Button>
                        <Button
                          onClick={() => setRejectModal({ type: 'booking', id: item.booking_id })}
                          className="flex-1 lg:h-14 h-12 rounded-2xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20 text-gray-500 dark:text-slate-500 font-bold gap-2"
                       >
                         <XCircle size={18} /> Decline
                       </Button>
                    </div>
                  </motion.div>
                ))}
                {pendingLendings.map((item, i) => (
                  <motion.div
                    key={`lending-${item.lending_id}`}
                    initial={{ opacity: 0, scale: 0.98 }}
                    animate={{ opacity: 1, scale: 1 }}
                    transition={{ delay: (pendingBookings.length + i) * 0.05 }}
                    className="glass-card group p-6 flex flex-col lg:flex-row gap-8 lg:items-center border-white/5 hover:border-white/10"
                  >
                    <div className="flex-1 space-y-6">
                       <div className="flex items-center justify-between">
                          <div className="flex items-center gap-3">
                             <span className="badge badge-pending">Equipment Pending</span>
                             <span className="text-[10px] font-bold text-gray-400 dark:text-slate-700 uppercase tracking-widest">ID: #{item.lending_id}</span>
                          </div>
                           <div className="flex items-center gap-3 text-gray-400 dark:text-slate-500">
                             <User size={14} />
                             <span className="text-xs font-bold text-gray-900 dark:text-white uppercase tracking-wider">{item.user_name}</span>
                             <span className="text-xs text-gray-400 dark:text-slate-600 hidden sm:block">({item.user_email})</span>
                          </div>
                       </div>

                       <div className="flex flex-col sm:flex-row gap-6 sm:items-center">
                          <div className="h-16 w-16 rounded-2xl bg-white/5 flex items-center justify-center shrink-0">
                             <Package size={28} className="text-purple-400" />
                          </div>
                          <div className="space-y-1">
                             <h3 className="text-xl font-bold text-gray-900 dark:text-white tracking-tight">{item.equipment_name}</h3>
                             <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500">
                                <span className="flex items-center gap-2"><Calendar size={12}/> {item.lending_date}</span>
                                <span className="flex items-center gap-2"><Clock size={12}/> {item.start_time?.substring(0,5)} \u2013 {item.end_time?.substring(0,5)}</span>
                             </div>
                          </div>
                       </div>

                       <div className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 flex items-start gap-4">
                          <FileText size={16} className="text-gray-400 dark:text-slate-600 mt-1 shrink-0" />
                          <p className="text-sm text-gray-500 dark:text-slate-400 leading-relaxed italic">"{item.purpose}"</p>
                       </div>
                    </div>

                    <div className="lg:w-48 flex lg:flex-col gap-3 shrink-0">
                       <Button
                         onClick={() => handleApprove(item.lending_id, 'lending')}
                         className="flex-1 lg:h-14 h-12 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold gap-2"
                       >
                         <CheckCircle size={18} /> Approve
                       </Button>
                        <Button
                          onClick={() => setRejectModal({ type: 'lending', id: item.lending_id })}
                          className="flex-1 lg:h-14 h-12 rounded-2xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 hover:bg-red-500/10 hover:text-red-400 hover:border-red-500/20 text-gray-500 dark:text-slate-500 font-bold gap-2"
                       >
                         <XCircle size={18} /> Decline
                       </Button>
                    </div>
                  </motion.div>
                ))}
              </>
            )}
          </motion.div>
        ) : tab === 'resources-equipment' ? (
          <motion.div
            key="resources-equipment"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
            className="space-y-8"
          >
            {/* Add Forms Section */}
            <div className="glass-card p-6">
              <button
                onClick={() => setShowAddResource(!showAddResource)}
                className="flex items-center justify-between w-full"
              >
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-2xl bg-emerald-500/10 flex items-center justify-center text-emerald-500">
                    <Building2 size={22} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white text-left">Add New Resource</h2>
                    <p className="text-xs text-gray-500 dark:text-slate-400 text-left">Register a lab, hall, or room</p>
                  </div>
                </div>
                {showAddResource ? <ChevronUp size={20} className="text-gray-400" /> : <ChevronDown size={20} className="text-gray-400" />}
              </button>
              <AnimatePresence>
                {showAddResource && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <form onSubmit={handleAddResource} className="space-y-6 mt-6 pt-6 border-t border-white/5">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1">Resource Name</label>
                        <input type="text" required value={resourceForm.name}
                          onChange={e => setResourceForm({ ...resourceForm, name: e.target.value })}
                          className="glass-input h-12 w-full" placeholder="e.g. AI Research Lab" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1">Type</label>
                          <select required value={resourceForm.type}
                            onChange={e => setResourceForm({ ...resourceForm, type: e.target.value })}
                            className="glass-input h-12 w-full">
                            <option value="Lab">Lab</option>
                            <option value="Seminar Hall">Seminar Hall</option>
                            <option value="Project Room">Project Room</option>
                            <option value="Conference Room">Conference Room</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1">Capacity</label>
                          <input type="number" required min="1" value={resourceForm.capacity}
                            onChange={e => setResourceForm({ ...resourceForm, capacity: e.target.value })}
                            className="glass-input h-12 w-full" placeholder="30" />
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1">Description</label>
                        <textarea value={resourceForm.description}
                          onChange={e => setResourceForm({ ...resourceForm, description: e.target.value })}
                          className="glass-input resize-none py-4 w-full" rows={3} placeholder="Brief description of the resource..." />
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1">Status</label>
                        <select value={resourceForm.status}
                          onChange={e => setResourceForm({ ...resourceForm, status: e.target.value })}
                          className="glass-input h-12 w-full">
                          <option value="active">Active</option>
                          <option value="maintenance">Maintenance</option>
                        </select>
                      </div>
                      <Button type="submit" disabled={resourceSubmitting}
                        className="w-full h-12 rounded-2xl bg-emerald-500 hover:bg-emerald-400 text-white font-bold gap-2">
                        {resourceSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
                        {resourceSubmitting ? 'Adding...' : 'Add Resource'}
                      </Button>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            <div className="glass-card p-6">
              <button
                onClick={() => setShowAddEquipment(!showAddEquipment)}
                className="flex items-center justify-between w-full"
              >
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-2xl bg-purple-500/10 flex items-center justify-center text-purple-500">
                    <Monitor size={22} />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold text-gray-900 dark:text-white text-left">Add New Equipment</h2>
                    <p className="text-xs text-gray-500 dark:text-slate-400 text-left">Add equipment to the lending inventory</p>
                  </div>
                </div>
                {showAddEquipment ? <ChevronUp size={20} className="text-gray-400" /> : <ChevronDown size={20} className="text-gray-400" />}
              </button>
              <AnimatePresence>
                {showAddEquipment && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <form onSubmit={handleAddEquipment} className="space-y-6 mt-6 pt-6 border-t border-white/5">
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1">Equipment Name</label>
                        <input type="text" required value={equipmentForm.name}
                          onChange={e => setEquipmentForm({ ...equipmentForm, name: e.target.value })}
                          className="glass-input h-12 w-full" placeholder="e.g. MacBook Pro M3" />
                      </div>
                      <div className="grid grid-cols-2 gap-4">
                        <div className="space-y-2">
                          <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1">Category</label>
                          <select required value={equipmentForm.type}
                            onChange={e => setEquipmentForm({ ...equipmentForm, type: e.target.value })}
                            className="glass-input h-12 w-full">
                            <option value="Laptop">Laptop</option>
                            <option value="Projector">Projector</option>
                            <option value="Camera">Camera</option>
                            <option value="Microphone">Microphone</option>
                            <option value="Speaker">Speaker</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1">Status</label>
                          <select value={equipmentForm.status}
                            onChange={e => setEquipmentForm({ ...equipmentForm, status: e.target.value })}
                            className="glass-input h-12 w-full">
                            <option value="Available">Available</option>
                            <option value="Maintenance">Maintenance</option>
                          </select>
                        </div>
                      </div>
                      <div className="space-y-2">
                        <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1">Image URL (optional)</label>
                        <input type="url" value={equipmentForm.image_url}
                          onChange={e => setEquipmentForm({ ...equipmentForm, image_url: e.target.value })}
                          className="glass-input h-12 w-full" placeholder="https://example.com/device.jpg" />
                      </div>
                      <Button type="submit" disabled={equipmentSubmitting}
                        className="w-full h-12 rounded-2xl bg-purple-500 hover:bg-purple-400 text-white font-bold gap-2">
                        {equipmentSubmitting ? <Loader2 size={18} className="animate-spin" /> : <Plus size={18} />}
                        {equipmentSubmitting ? 'Adding...' : 'Add Equipment'}
                      </Button>
                    </form>
                  </motion.div>
                )}
              </AnimatePresence>
            </div>

            {/* Manage Resources Table */}
            <div className="glass-card p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="h-12 w-12 rounded-2xl bg-amber-500/10 flex items-center justify-center text-amber-500">
                  <Building2 size={28} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Manage Resources</h2>
                  <p className="text-sm text-gray-500 dark:text-slate-400">Change resource availability between Active and Maintenance.</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 border-b border-white/5">
                      <th className="py-4 pr-4">Name</th>
                      <th className="py-4 pr-4">Type</th>
                      <th className="py-4 pr-4">Capacity</th>
                      <th className="py-4 pr-4">Status</th>
                      <th className="py-4">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {resourcesLoading ? (
                      <tr><td colSpan={5} className="py-16 text-center text-gray-400 dark:text-slate-500">Loading...</td></tr>
                    ) : resources.length === 0 ? (
                      <tr><td colSpan={5} className="py-16 text-center text-gray-400 dark:text-slate-500">No resources found.</td></tr>
                    ) : resources.map((r) => (
                      <tr key={r.resource_id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                        <td className="py-4 pr-4">
                          <span className="text-sm font-semibold text-gray-900 dark:text-white">{r.name}</span>
                        </td>
                        <td className="py-4 pr-4">
                          <span className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500">{r.type}</span>
                        </td>
                        <td className="py-4 pr-4">
                          <span className="text-sm text-gray-500 dark:text-slate-400">{r.capacity}</span>
                        </td>
                        <td className="py-4 pr-4">
                          <span className={`badge ${r.status === 'active' ? 'badge-available' : 'badge-rejected'}`}>
                            {r.status === 'active' ? 'Active' : 'Maintenance'}
                          </span>
                        </td>
                        <td className="py-4">
                          <div className="flex items-center gap-2">
                            <select
                              value={resourceSelectedStatus[r.resource_id] ?? r.status}
                              onChange={e => setResourceSelectedStatus(prev => ({ ...prev, [r.resource_id]: e.target.value }))}
                              className="glass-input h-10 text-xs px-3 py-0 w-36"
                            >
                              <option value="active">Active</option>
                              <option value="maintenance">Maintenance</option>
                            </select>
                            <Button
                              onClick={() => handleUpdateResourceStatus(r.resource_id, resourceSelectedStatus[r.resource_id] ?? r.status)}
                              disabled={updatingResourceId === r.resource_id}
                              className="h-10 px-4 rounded-xl bg-amber-500 hover:bg-amber-400 text-white font-bold text-xs gap-1.5"
                            >
                              {updatingResourceId === r.resource_id ? <Loader2 size={14} className="animate-spin" /> : null}
                              Update
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Manage Equipment Table */}
            <div className="glass-card p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="h-12 w-12 rounded-2xl bg-purple-500/10 flex items-center justify-center text-purple-500">
                  <Monitor size={28} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Manage Equipment</h2>
                  <p className="text-sm text-gray-500 dark:text-slate-400">Manage lending availability \u2014 Available, Borrowed, Overdue, or Maintenance.</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 border-b border-white/5">
                      <th className="py-4 pr-4">Name</th>
                      <th className="py-4 pr-4">Category</th>
                      <th className="py-4 pr-4">Status</th>
                      <th className="py-4">Action</th>
                    </tr>
                  </thead>
                  <tbody>
                    {equipmentLoading ? (
                      <tr><td colSpan={4} className="py-16 text-center text-gray-400 dark:text-slate-500">Loading...</td></tr>
                    ) : equipment.length === 0 ? (
                      <tr><td colSpan={4} className="py-16 text-center text-gray-400 dark:text-slate-500">No equipment found.</td></tr>
                    ) : equipment.map((item) => (
                      <tr key={item.equipment_id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                        <td className="py-4 pr-4">
                          <span className="text-sm font-semibold text-gray-900 dark:text-white">{item.name}</span>
                        </td>
                        <td className="py-4 pr-4">
                          <span className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500">{item.type}</span>
                        </td>
                        <td className="py-4 pr-4">
                          <span className={`badge ${
                            item.status === 'Available' ? 'badge-available' :
                            item.status === 'Borrowed' ? 'badge-borrowed' :
                            item.status === 'Overdue' ? 'badge-rejected' :
                            'badge-rejected'
                          }`}>
                            {item.status}
                          </span>
                        </td>
                        <td className="py-4">
                          <div className="flex items-center gap-2">
                            <select
                              value={equipmentSelectedStatus[item.equipment_id] ?? item.status}
                              onChange={e => setEquipmentSelectedStatus(prev => ({ ...prev, [item.equipment_id]: e.target.value }))}
                              className="glass-input h-10 text-xs px-3 py-0 w-40"
                            >
                              <option value="Available">Available</option>
                              <option value="Borrowed">Borrowed</option>
                              <option value="Overdue">Overdue</option>
                              <option value="Maintenance">Maintenance</option>
                            </select>
                            <Button
                              onClick={() => handleUpdateEquipmentStatus(item.equipment_id, equipmentSelectedStatus[item.equipment_id] ?? item.status)}
                              disabled={updatingEquipmentId === item.equipment_id}
                              className="h-10 px-4 rounded-xl bg-purple-500 hover:bg-purple-400 text-white font-bold text-xs gap-1.5"
                            >
                              {updatingEquipmentId === item.equipment_id ? <Loader2 size={14} className="animate-spin" /> : null}
                              Update
                            </Button>
                          </div>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </motion.div>
        ) : tab === 'audit-log' ? (
          <motion.div
            key="audit-log"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <div className="glass-card p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="h-12 w-12 rounded-2xl bg-cyan-500/10 flex items-center justify-center text-cyan-500">
                  <History size={28} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Audit Log</h2>
                  <p className="text-sm text-gray-500 dark:text-slate-400">Complete history of all state-changing actions. Undo or redo actions as needed.</p>
                </div>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left">
                  <thead>
                    <tr className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 border-b border-white/5">
                      <th className="py-4 pr-4">Timestamp</th>
                      <th className="py-4 pr-4">User</th>
                      <th className="py-4 pr-4">Action</th>
                      <th className="py-4 pr-4">Table</th>
                      <th className="py-4 pr-4">Record ID</th>
                      <th className="py-4 pr-4">Details</th>
                      <th className="py-4 pr-4">Status</th>
                      <th className="py-4">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {auditLogsLoading ? (
                      <tr><td colSpan={8} className="py-16 text-center text-gray-400 dark:text-slate-500">Loading...</td></tr>
                    ) : auditLogs.length === 0 ? (
                      <tr><td colSpan={8} className="py-16 text-center text-gray-400 dark:text-slate-500">No audit log entries found.</td></tr>
                    ) : auditLogs.map((log) => (
                      <tr key={log.audit_id} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                        <td className="py-4 pr-4">
                          <span className="text-xs text-gray-500 dark:text-slate-400 whitespace-nowrap">
                            {new Date(log.action_timestamp).toLocaleString()}
                          </span>
                        </td>
                        <td className="py-4 pr-4">
                          <span className="text-sm font-semibold text-gray-900 dark:text-white">{log.username}</span>
                          <span className="text-[10px] text-gray-400 dark:text-slate-600 block uppercase tracking-wider">{log.role}</span>
                        </td>
                        <td className="py-4 pr-4">
                          <span className={`badge ${
                            log.action_type === 'INSERT' ? 'badge-available' :
                            log.action_type === 'UPDATE' || log.action_type === 'STATUS_CHANGE' ? 'badge-borrowed' :
                            log.action_type === 'DELETE' || log.action_type === 'REJECT' || log.action_type === 'CANCEL' ? 'badge-rejected' :
                            log.action_type === 'APPROVE' ? 'badge-approved' :
                            log.action_type === 'RETURN' ? 'badge-returned' :
                            log.action_type === 'UNDO' ? 'badge-pending' :
                            log.action_type === 'REDO' ? 'badge-available' :
                            'badge-pending'
                          }`}>
                            {log.action_type}
                          </span>
                        </td>
                        <td className="py-4 pr-4">
                          <span className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500">{log.table_name}</span>
                        </td>
                        <td className="py-4 pr-4">
                          <span className="text-sm text-gray-500 dark:text-slate-400">#{log.record_id}</span>
                        </td>
                        <td className="py-4 pr-4 max-w-[200px]">
                          <div className="text-xs text-gray-500 dark:text-slate-400 truncate" title={formatAuditDetails(log)}>
                            <Eye size={12} className="inline mr-1" />
                            {formatAuditDetails(log)}
                          </div>
                        </td>
                        <td className="py-4 pr-4">
                          {log.action_type === 'UNDO' || log.action_type === 'REDO' ? (
                            <span className="badge badge-pending">{log.action_type}</span>
                          ) : log.is_undone ? (
                            <span className="badge badge-rejected">Undone</span>
                          ) : (
                            <span className="badge badge-available">Active</span>
                          )}
                        </td>
                        <td className="py-4">
                          {log.action_type !== 'UNDO' && log.action_type !== 'REDO' && (
                            <div className="flex items-center gap-2">
                              {!log.is_undone ? (
                                <Button
                                  onClick={() => handleUndo(log.audit_id)}
                                  disabled={undoingId === log.audit_id}
                                  className="h-9 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-white font-bold text-[10px] gap-1"
                                >
                                  {undoingId === log.audit_id ? <Loader2 size={12} className="animate-spin" /> : <RotateCcw size={12} />}
                                  Undo
                                </Button>
                              ) : (
                                <Button
                                  onClick={() => handleRedo(log.audit_id)}
                                  disabled={redoingId === log.audit_id}
                                  className="h-9 px-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-bold text-[10px] gap-1"
                                >
                                  {redoingId === log.audit_id ? <Loader2 size={12} className="animate-spin" /> : <Redo2 size={12} />}
                                  Redo
                                </Button>
                              )}
                            </div>
                          )}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
              {auditLogsTotal > auditLogLimit && (
                <div className="flex items-center justify-between mt-6 pt-4 border-t border-white/5">
                  <span className="text-xs text-gray-400 dark:text-slate-500">
                    Showing {auditLogPage * auditLogLimit + 1}\u2013{Math.min((auditLogPage + 1) * auditLogLimit, auditLogsTotal)} of {auditLogsTotal}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      onClick={() => fetchAuditLogs(auditLogPage - 1)}
                      disabled={auditLogPage === 0}
                      className="h-9 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 dark:text-slate-500 font-bold text-xs"
                    >
                      Previous
                    </Button>
                    <Button
                      onClick={() => fetchAuditLogs(auditLogPage + 1)}
                      disabled={(auditLogPage + 1) * auditLogLimit >= auditLogsTotal}
                      className="h-9 px-4 rounded-xl bg-white/5 hover:bg-white/10 text-gray-400 dark:text-slate-500 font-bold text-xs"
                    >
                      Next
                    </Button>
                  </div>
                </div>
              )}
            </div>
          </motion.div>
        ) : tab === 'ratings' ? (
          <motion.div
            key="ratings"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <div className="glass-card p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="h-12 w-12 rounded-2xl bg-red-500/10 flex items-center justify-center text-red-500">
                  <AlertCircle size={28} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Performance of Resources</h2>
                  <p className="text-sm text-gray-500 dark:text-slate-400">Resources and equipment with average rating below 3 stars. Consider maintenance or replacement.</p>
                </div>
              </div>
              {lowRatedLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3].map(i => <div key={i} className="h-16 rounded-2xl bg-white/5 animate-pulse" />)}
                </div>
              ) : lowRated.length === 0 ? (
                <div className="py-16 text-center border-2 border-dashed border-white/5 rounded-2xl">
                  <CheckCircle size={40} className="mx-auto text-emerald-400 mb-4" />
                  <h3 className="text-lg font-bold text-gray-500 dark:text-slate-400">All resources are well-rated</h3>
                  <p className="text-sm text-gray-400 dark:text-slate-600 mt-1">No resources or equipment with low ratings found.</p>
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left">
                    <thead>
                      <tr className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 border-b border-white/5">
                        <th className="py-4 pr-4">Name</th>
                        <th className="py-4 pr-4">Type</th>
                        <th className="py-4 pr-4">Avg Rating</th>
                        <th className="py-4">Reviews</th>
                      </tr>
                    </thead>
                    <tbody>
                      {lowRated.map((item, i) => (
                        <tr key={i} className="border-b border-white/5 hover:bg-white/[0.02] transition-colors">
                          <td className="py-4 pr-4">
                            <span className="text-sm font-semibold text-gray-900 dark:text-white">{item.item_name}</span>
                          </td>
                          <td className="py-4 pr-4">
                            <span className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500">{item.item_type}</span>
                          </td>
                          <td className="py-4 pr-4">
                            <div className="flex items-center gap-2">
                              <StarRating rating={item.avgRating} size={14} showEmpty />
                              <span className="text-sm font-bold text-red-400">{item.avgRating.toFixed(1)}</span>
                            </div>
                          </td>
                          <td className="py-4">
                            <span className="text-sm text-gray-500 dark:text-slate-400">{item.totalRatings}</span>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          </motion.div>
        ) : tab === 'timeline' ? (
          <motion.div
            key="timeline"
            initial={{ opacity: 0, y: 10 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -10 }}
          >
            <div className="glass-card p-6">
              <div className="flex items-center gap-4 mb-6">
                <div className="h-12 w-12 rounded-2xl bg-blue-500/10 flex items-center justify-center text-blue-500">
                  <Activity size={28} />
                </div>
                <div>
                  <h2 className="text-xl font-bold text-gray-900 dark:text-white">Recent Timeline</h2>
                  <p className="text-sm text-gray-500 dark:text-slate-400">Latest actions across all users \u2014 bookings, lendings, and approvals.</p>
                </div>
              </div>
              {timelineLoading ? (
                <div className="space-y-3">
                  {[1, 2, 3, 4, 5].map(i => <div key={i} className="h-16 rounded-2xl bg-white/5 animate-pulse" />)}
                </div>
              ) : timeline.length === 0 ? (
                <div className="py-16 text-center">
                  <Activity size={40} className="mx-auto text-gray-400 dark:text-slate-700 mb-4" />
                  <h3 className="text-lg font-bold text-gray-500 dark:text-slate-500">No recent activity</h3>
                  <p className="text-sm text-gray-400 dark:text-slate-600 mt-1">Actions will appear here as users interact with the system.</p>
                </div>
              ) : (
                <div className="space-y-3">
                  {timeline.map((event, i) => (
                    <motion.div
                      key={i}
                      initial={{ opacity: 0, x: -10 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: i * 0.05 }}
                      className="flex items-center gap-4 p-4 rounded-2xl bg-white/[0.02] border border-white/5 hover:bg-white/[0.04] transition-colors"
                    >
                      <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                        event.event_type === 'booking_created' ? 'bg-cyan-500/10 text-cyan-400' :
                        event.event_type === 'lending_created' ? 'bg-purple-500/10 text-purple-400' :
                        'bg-amber-500/10 text-amber-400'
                      }`}>
                        {event.event_type === 'booking_created' ? <Calendar size={18} /> :
                         event.event_type === 'lending_created' ? <Package size={18} /> :
                         <ShieldCheck size={18} />}
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-sm font-semibold text-gray-900 dark:text-white truncate">
                          <span className="text-gray-400 dark:text-slate-500 font-normal">{event.user_name}</span>
                          {' '}
                          {event.event_type === 'booking_created' ? 'booked' :
                           event.event_type === 'lending_created' ? 'borrowed' :
                            event.auto_flag ? 'auto-approved' : 'approved'}{' '}
                          <span className="text-gray-900 dark:text-white">{event.item_name}</span>
                          {event.admin_name && (
                            <span className="text-gray-400 dark:text-slate-500 font-normal"> by {event.admin_name}</span>
                          )}
                        </p>
                        <div className="flex items-center gap-3 mt-0.5">
                          {(() => {
                            const isExpired = event.isExpired == 1;
                            if (isExpired && event.status === 'Approved') {
                              return (
                                <span className="badge badge-expired text-[10px] px-2 py-0.5">
                                  <Clock size={10} /> Closed
                                </span>
                              );
                            }
                            return (
                              <>
                                {event.auto_flag && (
                                  <span className="badge badge-approved text-[10px] px-2 py-0.5">Auto</span>
                                )}
                                <span className={`text-[10px] font-bold uppercase tracking-widest ${
                                  event.status === 'Approved' || event.status === 'Pending' ? 'text-amber-400' :
                                  event.status === 'Rejected' ? 'text-red-400' :
                                  'text-gray-400 dark:text-slate-500'
                                }`}>
                                  {event.status || event.event_type}
                                </span>
                              </>
                            );
                          })()}
                          <span className="text-[10px] text-gray-400 dark:text-slate-600">
                            {new Date(event.ts || event.created_at).toLocaleString()}
                          </span>
                        </div>
                      </div>
                      <ChevronRight size={16} className="text-gray-400 dark:text-slate-600 shrink-0" />
                    </motion.div>
                  ))}
                </div>
              )}
            </div>
          </motion.div>
        ) : null}
      </AnimatePresence>

      {/* Decline Modal */}
      <AnimatePresence>
        {rejectModal && (
          <div className="modal-overlay">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="modal-content relative"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-red-500" />
              <div className="flex justify-between items-center mb-8">
                 <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Decline Request</h2>
                 <Button variant="ghost" size="icon" onClick={() => setRejectModal(null)} className="rounded-xl text-gray-400 dark:text-slate-500">
                    <X size={20} />
                 </Button>
              </div>
              <div className="space-y-6">
                 <div className="p-4 rounded-2xl bg-red-500/5 border border-red-500/10 flex items-start gap-3">
                    <ShieldCheck size={18} className="text-red-400 mt-0.5" />
                    <p className="text-sm text-gray-500 dark:text-slate-400 leading-relaxed">
                      Declining this request will notify the user immediately. Optionally provide a reason for the decision.
                    </p>
                 </div>
                 <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1">Rejection Commentary</label>
                    <textarea
                      value={rejectReason}
                      onChange={e => setRejectReason(e.target.value)}
                      className="glass-input resize-none py-4"
                      rows={3}
                      placeholder="Why is this request being declined?..."
                    />
                 </div>
                 <div className="flex gap-4">
                    <Button onClick={() => setRejectModal(null)} variant="ghost" className="flex-1 h-12 rounded-xl text-gray-500 dark:text-slate-400">
                      Abort
                    </Button>
                    <Button
                      onClick={handleReject}
                      disabled={submitting}
                      className="flex-1 h-12 rounded-xl bg-red-500 hover:bg-red-400 text-white font-bold gap-2"
                    >
                      <Send size={16} /> Confirm Decline
                    </Button>
                 </div>
              </div>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

export default AdminPanel;
