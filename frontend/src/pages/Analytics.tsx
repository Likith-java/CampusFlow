import React, { useState, useEffect } from 'react';
import { 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  Tooltip, 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  LineChart, 
  Line, 
  CartesianGrid, 
  Legend,
  AreaChart,
  Area
} from 'recharts';
import { 
  BarChart2, 
  Package, 
  Calendar, 
  TrendingUp,
  Activity,
  Box,
  Zap
} from 'lucide-react';
import { adminApi } from '../services/api';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';

const COLORS = ['#06b6d4', '#3b82f6', '#8b5cf6', '#f59e0b', '#10b981', '#f43f5e'];

const CustomTooltip = ({ active, payload, label }: any) => {
  if (active && payload && payload.length) {
    return (
      <div className="glass-card px-4 py-3 border-white/10 shadow-2xl">
        <p className="text-[10px] font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-2">{label}</p>
        {payload.map((p: any, i: number) => (
          <div key={i} className="flex items-center justify-between gap-8 mb-1 last:mb-0">
            <div className="flex items-center gap-2">
               <div className="h-2 w-2 rounded-full" style={{ background: p.fill || p.stroke }} />
               <span className="text-xs text-gray-600 dark:text-slate-300">{p.name}</span>
            </div>
            <span className="text-xs font-bold text-gray-900 dark:text-white">{p.value}</span>
          </div>
        ))}
      </div>
    );
  }
  return null;
};

const Analytics: React.FC = () => {
  const [data, setData] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    adminApi.getAnalytics()
      .then(res => setData(res.data))
      .catch(() => toast.error('Analytics sync failed'))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className="space-y-8 page-enter">
        <h1 className="text-3xl font-extrabold text-white tracking-tight">Intelligence Dashboard</h1>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-28 rounded-3xl bg-white/5 animate-pulse" />)}
        </div>
      </div>
    );
  }

  if (!data) return null;

  const { summary, topResources, monthlyTrend, equipByCategory } = data;

  const summaryCards = [
    { label: 'Total Reservations', value: summary.totalBookings, icon: <Calendar size={20}/>, color: 'from-blue-500/20 to-blue-600/5 border-blue-500/20' },
    { label: 'Asset Utilization', value: summary.totalLendings, icon: <Box size={20}/>, color: 'from-purple-500/20 to-purple-600/5 border-purple-500/20' },
    { label: 'Network Throughput', value: '99.8%', icon: <Zap size={20}/>, color: 'from-emerald-500/20 to-emerald-600/5 border-emerald-500/20' },
  ];

  return (
    <div className="space-y-10 page-enter pb-20">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Intelligence Dashboard</h1>
          <p className="text-gray-500 dark:text-slate-400 mt-1">Cross-departmental resource metrics and behavioral analysis.</p>
        </div>
      </div>

      {/* Primary Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        {summaryCards.map((c, i) => (
          <motion.div 
            key={i}
            initial={{ opacity: 0, scale: 0.95 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ delay: i * 0.1 }}
            className={`glass-card bg-gradient-to-br ${c.color} border p-6 group hover:translate-y-[-4px] transition-all`}
          >
            <div className="flex justify-between items-center">
              <div>
                <p className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-[0.2em]">{c.label}</p>
                <p className="text-4xl font-black text-gray-900 dark:text-white mt-2 tracking-tight group-hover:scale-105 transition-transform origin-left">{c.value}</p>
              </div>
              <div className="h-12 w-12 rounded-2xl bg-gray-100 dark:bg-white/5 flex items-center justify-center text-gray-400/40 dark:text-white/40 group-hover:text-gray-900 dark:group-hover:text-white transition-colors">
                {c.icon}
              </div>
            </div>
          </motion.div>
        ))}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
        {/* Resource Demand */}
        <motion.div 
           initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.3 }}
           className="glass-card p-8 border-white/5"
        >
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-3">
              <Activity size={20} className="text-cyan-400" /> Venue Popularity Index
            </h3>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={topResources} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="barGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#06b6d4" stopOpacity={0.8}/>
                    <stop offset="100%" stopColor="#3b82f6" stopOpacity={0.3}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis dataKey="name" tick={{ fill: '#475569', fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#475569', fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(255,255,255,0.03)' }} />
                <Bar dataKey="booking_count" name="Demand" fill="url(#barGradient)" radius={[8, 8, 0, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Growth Trend */}
        <motion.div 
           initial={{ opacity: 0, y: 20 }} animate={{ opacity: 1, y: 0 }} transition={{ delay: 0.4 }}
           className="glass-card p-8 border-white/5"
        >
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-3">
              <TrendingUp size={20} className="text-emerald-400" /> Organizational Velocity
            </h3>
          </div>
          <div className="h-[250px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={monthlyTrend} margin={{ top: 0, right: 0, bottom: 0, left: -20 }}>
                <defs>
                  <linearGradient id="trendGradient" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#10b981" stopOpacity={0.4}/>
                    <stop offset="100%" stopColor="#10b981" stopOpacity={0}/>
                  </linearGradient>
                </defs>
                <CartesianGrid strokeDasharray="3 3" stroke="rgba(255,255,255,0.03)" vertical={false} />
                <XAxis dataKey="month" tick={{ fill: '#475569', fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} />
                <YAxis tick={{ fill: '#475569', fontSize: 10, fontWeight: 700 }} axisLine={false} tickLine={false} />
                <Tooltip content={<CustomTooltip />} />
                <Area type="monotone" dataKey="count" name="Output" stroke="#10b981" strokeWidth={3} fill="url(#trendGradient)" />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        </motion.div>

        {/* Inventory Distribution */}
        <motion.div 
           initial={{ opacity: 0, scale: 0.98 }} animate={{ opacity: 1, scale: 1 }} transition={{ delay: 0.5 }}
           className="lg:col-span-2 glass-card p-8 border-white/5 overflow-hidden relative"
        >
          <div className="flex items-center justify-between mb-10">
            <h3 className="text-lg font-bold text-gray-900 dark:text-white flex items-center gap-3">
              <Package size={20} className="text-purple-400" /> Asset Inventory Breakdown
            </h3>
          </div>
          <div className="flex flex-col md:flex-row items-center gap-12">
            <div className="w-[300px] h-[300px] shrink-0 relative">
               <ResponsiveContainer width="100%" height="100%">
                 <PieChart>
                    <Pie 
                      data={equipByCategory} 
                      dataKey="total" 
                      nameKey="category" 
                      cx="50%" cy="50%" 
                      outerRadius={120} 
                      innerRadius={80}
                      paddingAngle={5}
                      stroke="none"
                    >
                      {equipByCategory.map((_: any, i: number) => <Cell key={i} fill={COLORS[i % COLORS.length]} />)}
                    </Pie>
                    <Tooltip content={<CustomTooltip />} />
                 </PieChart>
               </ResponsiveContainer>
               <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <div className="text-center">
                     <p className="text-[10px] font-bold text-gray-400 dark:text-slate-500 uppercase tracking-[0.2em]">Inventory</p>
                     <p className="text-2xl font-black text-gray-900 dark:text-white">{summary.availableEquipment + summary.borrowedEquipment}</p>
                  </div>
               </div>
            </div>

            <div className="flex-1 w-full space-y-6">
               <div className="grid grid-cols-2 gap-4">
                  {equipByCategory.map((cat: any, i: number) => (
                    <div key={i} className="p-4 rounded-2xl bg-white/[0.03] border border-white/5 flex items-center justify-between">
                       <div className="flex items-center gap-3">
                          <div className="h-2 w-2 rounded-full" style={{ background: COLORS[i % COLORS.length] }} />
                          <span className="text-xs font-bold text-gray-900 dark:text-white">{cat.category}</span>
                       </div>
                       <span className="text-xs font-bold text-gray-400 dark:text-slate-500">{cat.total} Units</span>
                    </div>
                  ))}
               </div>
               
               <div className="p-6 rounded-2xl bg-gradient-to-br from-white/[0.03] to-transparent border border-white/5">
                  <h4 className="text-xs font-bold text-gray-400 dark:text-slate-500 uppercase tracking-widest mb-4">Availability Insights</h4>
                  <div className="space-y-4">
                    {equipByCategory.slice(0, 3).map((cat: any, i: number) => (
                       <div key={i} className="space-y-2">
                          <div className="flex justify-between text-[10px] font-bold uppercase tracking-widest">
                             <span className="text-gray-500 dark:text-slate-400">{cat.category}</span>
                             <span className="text-cyan-400">{Math.round((cat.available / cat.total) * 100)}% Avail</span>
                          </div>
                          <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                             <motion.div 
                               initial={{ width: 0 }}
                               animate={{ width: `${(cat.available / cat.total) * 100}%` }}
                               transition={{ delay: 0.8 + i * 0.1, duration: 1 }}
                               className="h-full bg-cyan-500 shadow-[0_0_8px_rgba(34,211,238,0.5)]" 
                             />
                          </div>
                       </div>
                    ))}
                  </div>
               </div>
            </div>
          </div>
        </motion.div>
      </div>
    </div>
  );
};

export default Analytics;
