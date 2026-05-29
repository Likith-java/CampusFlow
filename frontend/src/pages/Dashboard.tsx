import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import {
  Calendar,
  Package,
  CheckCircle2,
  Clock,
  ArrowUpRight,
  Zap,
  TrendingUp,
  Activity,
  ChevronRight,
  Sparkles,
  AlertCircle
} from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { bookingApi, lendingApi, penaltyApi, adminApi } from '../services/api';
import { motion } from 'framer-motion';
import { useRefresh } from '../context/RefreshContext';

const Dashboard: React.FC = () => {
  const { user, isAdmin } = useAuth();
  const { userRequestsKey } = useRefresh();
  const [stats, setStats] = useState({ approved: 0, pending: 0, borrowed: 0, total: 0 });
  const [activities, setActivities] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [penaltyCount, setPenaltyCount] = useState(0);

  useEffect(() => {
    const fetchData = async () => {
      try {
        if (isAdmin()) {
          const [gRes, tRes] = await Promise.all([
            adminApi.getGlobalStats(),
            adminApi.getRecentTimeline(5),
            penaltyApi.check()
          ]);
          setStats({
            approved: gRes.data.activeBookings,
            pending: gRes.data.pendingRequests,
            borrowed: gRes.data.equipmentOut,
            total: gRes.data.totalLifetime
          });
          setActivities(tRes.data || []);
          const pRes = await penaltyApi.check();
          setPenaltyCount(pRes.data.count);
        } else {
          const [bRes, lRes] = await Promise.all([bookingApi.getMy(), lendingApi.getMy()]);

          const b = bRes.data;
          const l = lRes.data;

          setStats({
            approved: b.filter((x: any) => x.status === 'Approved' && x.isExpired != 1).length,
            pending: [...b, ...l].filter((x: any) => x.status === 'Pending').length,
            borrowed: l.filter((x: any) => x.status === 'Approved' && x.isExpired != 1).length,
            total: b.length + l.length
          });

          const combined = [
            ...b.map((x: any) => ({ ...x, type: 'Booking', title: x.resource_name })),
            ...l.map((x: any) => ({ ...x, type: 'Lending', title: x.equipment_name }))
          ].sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
            .slice(0, 5);

          setActivities(combined);
          const pRes = await penaltyApi.check();
          setPenaltyCount(pRes.data.count);
        }
      } catch (err) {
        console.error(err);
      } finally {
        setLoading(false);
      }
    };
    fetchData();
  }, [userRequestsKey]);

  const cardVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: (i: number) => ({
      opacity: 1,
      y: 0,
      transition: { delay: i * 0.1, duration: 0.5 }
    })
  };

  const statItems = [
    { name: 'Active Bookings', value: stats.approved, icon: <CheckCircle2 className="text-emerald-400" />, gradient: 'from-emerald-500/20 to-emerald-600/5' },
    { name: 'Pending Requests', value: stats.pending, icon: <Clock className="text-amber-400" />, gradient: 'from-amber-500/20 to-amber-600/5' },
    { name: 'Equipment Out', value: stats.borrowed, icon: <Package className="text-blue-400" />, gradient: 'from-blue-500/20 to-blue-600/5' },
    { name: 'Total Lifetime', value: stats.total, icon: <TrendingUp className="text-cyan-400" />, gradient: 'from-cyan-500/20 to-cyan-600/5' },
  ];

  return (
    <div className="space-y-8 page-enter">
      {/* Welcome Header */}
      <motion.div
        initial={{ opacity: 0, x: -20 }}
        animate={{ opacity: 1, x: 0 }}
        className="flex flex-col md:flex-row md:items-center justify-between gap-4"
      >
        <div>
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">
            Hi, <span className="gradient-text">{user?.name.split(' ')[0]}</span> ✨
          </h1>
          <p className="text-gray-500 dark:text-slate-400 mt-1">Here's what's happening on campus today.</p>
        </div>
        <div className="flex gap-2">
          <Link to="/book-resource" className="btn-primary shadow-xl shadow-cyan-500/20">
            <Calendar size={18} /> Reserve a Space
          </Link>
          {isAdmin() && (
            <Link to="/admin" className="flex items-center gap-2 px-5 py-2.5 rounded-xl bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-900 dark:text-white font-medium hover:bg-gray-200 dark:hover:bg-white/10 transition-all">
              <Zap size={18} className="text-amber-400" /> Admin Queue
            </Link>
          )}
        </div>
      </motion.div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        {statItems.map((item, i) => (
          <motion.div
            key={item.name}
            custom={i}
            initial="hidden"
            animate="visible"
            variants={cardVariants}
            className={`glass-card p-6 bg-gradient-to-br ${item.gradient} border-white/10 relative overflow-hidden group`}
          >
            <div className="absolute top-0 right-0 p-4 opacity-10 group-hover:opacity-20 transition-opacity">
              {React.cloneElement(item.icon as React.ReactElement, { size: 64 })}
            </div>
            <div className="flex flex-col">
              <div className="p-2 w-fit rounded-lg bg-white/5 mb-4">
                {item.icon}
              </div>
              <span className="text-3xl font-bold text-gray-900 dark:text-white tracking-tight">
                {loading ? '...' : item.value}
              </span>
              <span className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 mt-1">
                {item.name}
              </span>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        {/* Recent Activity Feed */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.4 }}
          className="lg:col-span-8 glass-card p-6 border-white/5"
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-2">
              <Activity size={20} className="text-cyan-400" /> Recent Timeline
            </h3>
            <Link to="/my-requests" className="text-xs font-bold text-cyan-400 uppercase tracking-widest hover:text-cyan-300 transition-colors flex items-center gap-1">
              Audit Logs <ArrowUpRight size={14} />
            </Link>
          </div>

          <div className="space-y-3">
            {loading ? (
              [1, 2, 3].map(i => <div key={i} className="h-16 rounded-2xl bg-white/5 animate-pulse" />)
            ) : activities.length === 0 ? (
              <div className="py-12 text-center text-gray-400 dark:text-slate-500 border-2 border-dashed border-gray-200 dark:border-white/5 rounded-2xl">
                No recent activity found.
              </div>
            ) : (
              activities.map((act, i) => (
                <motion.div
                  key={i}
                  initial={{ opacity: 0, x: -10 }}
                  animate={{ opacity: 1, x: 0 }}
                  transition={{ delay: 0.5 + i * 0.1 }}
                  className="group flex items-center justify-between p-4 rounded-2xl bg-white/5 hover:bg-white/10 transition-all border border-transparent hover:border-white/10"
                >
                  <div className="flex items-start gap-4 flex-1">
                    {act.event_type ? (
                      <div className={`h-10 w-10 rounded-xl flex items-center justify-center shrink-0 ${
                        act.event_type === 'booking_created' ? 'bg-cyan-500/10 text-cyan-400' :
                        act.event_type === 'lending_created' ? 'bg-purple-500/10 text-purple-400' :
                        'bg-amber-500/10 text-amber-400'
                      }`}>
                        {act.event_type === 'booking_created' ? <Calendar size={18} /> :
                         act.event_type === 'lending_created' ? <Package size={18} /> :
                         <Zap size={18} />}
                      </div>
                    ) : (
                      <div className={`h-10 w-10 rounded-xl flex items-center justify-center font-bold text-xs shrink-0
                        ${act.type === 'Booking' ? 'bg-blue-500/10 text-blue-400' : 'bg-purple-500/10 text-purple-400'}`}>
                        {act.type === 'Booking' ? 'BK' : 'EQ'}
                      </div>
                    )}
                    <div className="flex-1 min-w-0">
                      {act.event_type ? (
                        <>
                          <p className="text-sm font-bold text-gray-900 dark:text-white truncate">
                            <span className="text-gray-400 dark:text-slate-500 font-normal">{act.user_name}</span>
                            {' '}
                            {act.event_type === 'booking_created' ? 'booked' :
                             act.event_type === 'lending_created' ? 'borrowed' :
                              act.auto_flag ? 'auto-approved' : 'approved'}{' '}
                            <span className="text-gray-900 dark:text-white">{act.item_name}</span>
                            {act.admin_name && (
                              <span className="text-gray-400 dark:text-slate-500 font-normal"> by {act.admin_name}</span>
                            )}
                          </p>
                          <div className="flex items-center gap-2 mt-1">
                            {act.auto_flag && (
                              <span className="badge badge-approved text-[9px] px-1.5 py-0">Auto</span>
                            )}
                            <span className="text-[10px] text-gray-400 dark:text-slate-600">
                              {new Date(act.ts || act.created_at).toLocaleString()}
                            </span>
                          </div>
                        </>
                      ) : (
                        <>
                          <p className="text-sm font-bold text-gray-900 dark:text-white group-hover:text-cyan-400 transition-colors truncate">{act.title}</p>
                          <p className="text-xs text-gray-400 dark:text-slate-500 font-medium">
                            {act.type} • {new Date(act.created_at).toLocaleDateString()}
                          </p>
                          {act.admin_remark && (act.status === 'Approved' || act.status === 'Rejected') && (
                            <p className={`text-[11px] mt-1 italic truncate flex items-center gap-1 ${act.approval_admin_id === null ? 'text-emerald-400' : 'text-gray-500 dark:text-slate-500'}`}>
                              {act.approval_admin_id === null && <Sparkles size={11} />}
                              "{act.admin_remark}"
                            </p>
                          )}
                        </>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4 shrink-0">
                    {(() => {
                      const isExpired = act.isExpired == 1;
                      const isAutoApproved = act.status === 'Approved' && act.approval_admin_id === null;
                      if (isExpired && act.status === 'Approved') {
                        return (
                          <span className="badge badge-expired" title="This reservation has passed its end time.">
                            <Clock size={12} /> Closed
                          </span>
                        );
                      }
                      return (
                        <span className={`badge ${
                          act.auto_flag ? 'badge-approved' :
                          isAutoApproved ? 'badge-approved' :
                          act.status === 'Approved' ? 'badge-approved' :
                          act.status === 'Pending' ? 'badge-pending' : 'badge-rejected'
                        }`} title={isAutoApproved ? 'Automatically approved – slot was free' : act.status}>
                          {act.auto_flag ? <><Zap size={12} /> Auto</> :
                           isAutoApproved ? <><Zap size={12} /> Approved (Auto)</> : act.status}
                        </span>
                      );
                    })()}
                    <ChevronRight size={16} className="text-gray-300 dark:text-slate-700 group-hover:text-gray-400 dark:group-hover:text-slate-400" />
                  </div>
                </motion.div>
              ))
            )}
          </div>
        </motion.div>

        {/* Quick Tips / System Info */}
        <motion.div
          initial={{ opacity: 0, scale: 0.98 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ delay: 0.5 }}
          className="lg:col-span-4 space-y-6"
        >
          <div className="glass-card p-6 bg-gradient-to-br from-cyan-500/10 to-blue-600/5 border-cyan-500/20">
            <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-4">Smart Tip 💡</h4>
            <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed">
              Always request equipment at least <b><u>24 hours in advance</u></b> for guaranteed preparation by the IT department.
            </p>
          </div>

          {penaltyCount > 0 && (
            <div className="glass-card p-6 bg-gradient-to-br from-red-500/10 to-rose-600/5 border-red-500/20">
              <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-4 flex items-center gap-2">
                <AlertCircle size={16} className="text-red-400" /> Active Penalties
              </h4>
              <p className="text-xs text-gray-500 dark:text-slate-400 leading-relaxed">
                You have <span className="text-red-400 font-bold">{penaltyCount}</span> active penalty(ies). Resolve overdue items to request new equipment.
              </p>
            </div>
          )}

          <div className="glass-card p-6 border-white/5">
            <h4 className="text-sm font-bold text-gray-900 dark:text-white mb-4 uppercase tracking-widest">System Health</h4>
            <div className="space-y-4">
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-400 dark:text-slate-500">API Gateway</span>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-400 dark:text-slate-500">DB Persistence</span>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              </div>
              <div className="flex justify-between items-center">
                <span className="text-xs text-gray-400 dark:text-slate-500">Cloud Storage</span>
                <span className="h-1.5 w-1.5 rounded-full bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]" />
              </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Dashboard;
