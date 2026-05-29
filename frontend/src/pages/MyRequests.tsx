import React, { useState, useEffect } from 'react';
import { 
  Calendar, 
  Clock, 
  MapPin, 
  Package, 
  X, 
  RefreshCw, 
  Undo2, 
  History,
  AlertCircle,
  MessageSquare,
  User,
  Zap,
  QrCode,
  Star
} from 'lucide-react';
import { bookingApi, lendingApi, waitlistApi } from '../services/api';
import { Button } from '../components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useRefresh } from '../context/RefreshContext';
import QRModal from '../components/ui/QRModal';
import RatingModal from '../components/ui/RatingModal';

const MyRequests: React.FC = () => {
  const [activeTab, setActiveTab] = useState<'bookings' | 'lendings' | 'waitlist'>('bookings');
  const [bookings, setBookings] = useState<any[]>([]);
  const [lendings, setLendings] = useState<any[]>([]);
  const [waitlist, setWaitlist] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [qrModal, setQrModal] = useState<{ type: 'booking' | 'lending'; id: number } | null>(null);
  const [ratingModal, setRatingModal] = useState<any | null>(null);
  const { userRequestsKey } = useRefresh();

  const fetchData = async () => {
    setLoading(true);
    try {
      const [bRes, lRes, wRes] = await Promise.all([bookingApi.getMy(), lendingApi.getMy(), waitlistApi.getMy()]);
      setBookings(bRes.data);
      setLendings(lRes.data);
      setWaitlist(wRes.data);
    } catch {
      toast.error('Sync failed');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { fetchData(); }, [userRequestsKey]);

  const handleCancelBooking = async (id: number) => {
    try {
      await bookingApi.cancel(id);
      toast.success('Booking rescinded');
      fetchData();
    } catch {
      toast.error('Operation failed');
    }
  };

  const handleCancelLending = async (id: number) => {
    try {
      await lendingApi.cancel(id);
      toast.success('Request revoked');
      fetchData();
    } catch {
      toast.error('Operation failed');
    }
  };

  const handleLeaveWaitlist = async (id: number) => {
    try {
      await waitlistApi.leave(id);
      toast.success('Removed from waitlist');
      fetchData();
    } catch {
      toast.error('Operation failed');
    }
  };

  const handleReturn = async (id: number) => {
    try {
      await lendingApi.return(id);
      toast.success('Equipment returned');
      fetchData();
    } catch {
      toast.error('Sync error');
    }
  };

  return (
    <div className="space-y-8 page-enter">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Personal Activity</h1>
          <p className="text-gray-500 dark:text-slate-400">Manage your existing reservations and lendings.</p>
        </div>
        <Button 
          variant="ghost" 
          onClick={fetchData}
          className="rounded-xl gap-2 text-gray-400 dark:text-slate-500 hover:text-cyan-400 hover:bg-cyan-500/10"
        >
          <RefreshCw size={16} className={loading ? 'animate-spin' : ''} /> Force Sync
        </Button>
      </div>

      {/* Modern Tabs */}
      <div className="flex gap-1 p-1 bg-white/5 rounded-2xl border border-white/10 w-fit">
        {[
          { id: 'bookings', label: 'Room Reservations', icon: <Calendar size={16}/> },
          { id: 'lendings', label: 'Equipment Loans', icon: <Package size={16}/> },
          { id: 'waitlist', label: 'Waitlist', icon: <Clock size={16}/> },
        ].map(t => (
          <button
            key={t.id}
            onClick={() => setActiveTab(t.id as any)}
            className={`flex items-center gap-2 px-6 py-2.5 rounded-xl text-sm font-bold uppercase tracking-widest transition-all
              ${activeTab === t.id ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20' : 'text-gray-400 dark:text-slate-500 hover:text-gray-900 dark:hover:text-white'}`}
          >
            {t.icon} {t.label}
          </button>
        ))}
      </div>

      {/* Content Area */}
      <AnimatePresence mode="wait">
        <motion.div
          key={activeTab}
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          exit={{ opacity: 0, x: -20 }}
          transition={{ duration: 0.3 }}
          className="space-y-4"
        >
          {loading ? (
             [1, 2, 3].map(i => <div key={i} className="h-24 rounded-2xl bg-white/5 animate-pulse" />)
          ) : (() => {
            const items = activeTab === 'bookings' ? bookings : activeTab === 'lendings' ? lendings : waitlist;
            return items.length === 0 ? (
            <div className="py-24 text-center glass-card border-dashed border-white/10">
               <History size={48} className="mx-auto text-gray-400 dark:text-slate-700 mb-4" />
               <h3 className="text-lg font-bold text-gray-500 dark:text-slate-500">No activity yet</h3>
               <p className="text-sm text-gray-400 dark:text-slate-600 mt-1">Start by browsing the catalog.</p>
            </div>
          ) : items.map((item, i) => (
            activeTab === 'waitlist' ? (
              <motion.div
                key={i}
                initial={{ opacity: 0, y: 10 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{ delay: i * 0.05 }}
                className="glass-card group p-5 flex flex-col md:flex-row gap-6 md:items-center justify-between border-white/5 hover:border-white/10 transition-colors"
              >
                <div className="flex items-start gap-5">
                  <div className="h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 bg-amber-500/10 text-amber-400">
                    <Clock size={22} />
                  </div>
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-3">
                      <h3 className="text-lg font-bold text-gray-900 dark:text-white leading-none">{item.item_name || (item.request_type === 'Booking' ? 'Resource' : 'Equipment')}</h3>
                      <span className={`badge ${item.status === 'Waiting' ? 'badge-pending' : item.status === 'Promoted' ? 'badge-approved' : 'badge-rejected'}`}>
                        {item.status === 'Promoted' ? <><Zap size={12} /> Promoted</> : item.status}
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs font-medium text-gray-400 dark:text-slate-500 mt-2">
                      <span className="flex items-center gap-1.5"><Calendar size={12}/> {item.requested_date}</span>
                      <span className="flex items-center gap-1.5"><Clock size={12}/> {item.start_time?.substring(0, 5)} – {item.end_time?.substring(0, 5)}</span>
                      <span className="flex items-center gap-1.5 font-bold text-amber-400">Position #{item.position}</span>
                    </div>
                  </div>
                </div>
                <div className="flex items-center gap-3 shrink-0">
                  {item.status === 'Waiting' && (
                    <Button
                      variant="ghost"
                      onClick={() => handleLeaveWaitlist(item.waitlist_id)}
                      className="rounded-xl gap-2 text-red-500/70 hover:text-red-400 hover:bg-red-400/10 border border-transparent hover:border-red-400/20 px-5"
                    >
                      <X size={16} /> Leave waitlist
                    </Button>
                  )}
                </div>
              </motion.div>
            ) : (
            <motion.div
              key={i}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass-card group p-5 flex flex-col md:flex-row gap-6 md:items-center justify-between border-white/5 hover:border-white/10 transition-colors"
            >
              <div className="flex items-start gap-5">
                 <div className={`h-12 w-12 rounded-2xl flex items-center justify-center shrink-0
                   ${activeTab === 'bookings' ? 'bg-blue-500/10 text-blue-400' : 'bg-purple-500/10 text-purple-400'}`}>
                    {activeTab === 'bookings' ? <Calendar size={22} /> : <Package size={22} />}
                 </div>
                 <div className="space-y-1">
                     <div className="flex flex-wrap items-center gap-3">
                         <h3 className="text-lg font-bold text-gray-900 dark:text-white leading-none">{activeTab === 'bookings' ? item.resource_name : item.equipment_name}</h3>
                        {(() => {
                          const isExpired = item.isExpired == 1;
                          const isAutoApproved = item.status === 'Approved' && item.approval_admin_id === null;
                          const isOverdue = item.status === 'Overdue';
                          if (isExpired && item.status === 'Approved') {
                            return (
                              <span className="badge badge-expired" title="This reservation has passed its end time.">
                                <Clock size={12} /> Closed / Validity Over
                              </span>
                            );
                          }
                          return (
                            <span className={`badge ${
                              isAutoApproved ? 'badge-approved' : 
                              item.status === 'Approved' ? 'badge-approved' : 
                              item.status === 'Pending' ? 'badge-pending' : 
                              item.status === 'Returned' ? 'badge-returned' : 
                              isOverdue ? 'badge-rejected' :
                              'badge-rejected'
                            }`} title={isAutoApproved ? 'Automatically approved – slot was free' : isOverdue ? 'Overdue - return immediately' : item.status}>
                              {isAutoApproved ? <><Zap size={12} /> Approved (Auto)</> : isOverdue ? <><AlertCircle size={12} /> Overdue</> : item.status}
                            </span>
                          );
                        })()}
                     </div>
                     <div className="flex flex-wrap gap-x-6 gap-y-1 text-xs font-medium text-gray-400 dark:text-slate-500 mt-2">
                       <span className="flex items-center gap-1.5"><Calendar size={12}/> {item.booking_date || item.lending_date}</span>
                       <span className="flex items-center gap-1.5"><Clock size={12}/> {item.start_time?.substring(0, 5)} – {item.end_time?.substring(0, 5)}</span>
                       {item.location && <span className="flex items-center gap-1.5"><MapPin size={12}/> {item.location}</span>}
                    </div>
                    <p className="text-xs italic text-gray-400 dark:text-slate-600 mt-2">"{item.purpose}"</p>
                    {item.admin_remark && (item.status === 'Approved' || item.status === 'Rejected') && (
                      <div className={`flex items-start gap-2 mt-3 p-2.5 rounded-xl border ${item.approval_admin_id === null ? 'bg-emerald-500/5 border-emerald-500/20' : 'bg-white/5 border-white/10'}`}>
                        {item.approval_admin_id === null ? (
                          <Zap size={14} className="text-emerald-400 mt-0.5 shrink-0" />
                        ) : (
                          <MessageSquare size={14} className="text-gray-400 dark:text-slate-500 mt-0.5 shrink-0" />
                        )}
                        <div>
                          <p className="text-xs text-gray-300 dark:text-slate-300 leading-relaxed">"{item.admin_remark}"</p>
                          {item.admin_name && (
                            <p className="text-[11px] font-medium text-gray-400 dark:text-slate-500 mt-0.5 flex items-center gap-1">
                              <User size={11} /> {item.admin_name}
                            </p>
                          )}
                          {item.approval_admin_id === null && (
                            <p className="text-[11px] font-medium text-emerald-400 mt-0.5 flex items-center gap-1">
                              <Zap size={11} /> Auto-Approved
                            </p>
                          )}
                        </div>
                      </div>
                    )}
                  </div>
               </div>

                <div className="flex items-center gap-3 shrink-0">
                  {(() => {
                    const isExpired = item.isExpired == 1;
                    if (isExpired && item.status === 'Approved') {
                      return (
                        <Button
                          variant="ghost"
                          onClick={() => setRatingModal({
                            type: activeTab === 'bookings' ? 'resource' : 'equipment',
                            id: activeTab === 'bookings' ? item.resource_id : item.equipment_id,
                            name: activeTab === 'bookings' ? item.resource_name : item.equipment_name
                          })}
                          className="rounded-xl gap-2 text-amber-500/70 hover:text-amber-400 hover:bg-amber-400/10 border border-transparent hover:border-amber-400/20 px-5"
                        >
                          <Star size={16} /> Rate
                        </Button>
                      );
                    }
                    return (
                      <>
                        {item.status === 'Pending' && (
                          <Button 
                           variant="ghost" 
                           onClick={() => activeTab === 'bookings' ? handleCancelBooking(item.booking_id) : handleCancelLending(item.lending_id)}
                           className="rounded-xl gap-2 text-red-500/70 hover:text-red-400 hover:bg-red-400/10 border border-transparent hover:border-red-400/20 px-5"
                          >
                            <X size={16} /> Rescind
                          </Button>
                        )}
                        {item.status === 'Approved' && (
                           <Button 
                             onClick={() => setQrModal({ type: activeTab === 'bookings' ? 'booking' : 'lending', id: activeTab === 'bookings' ? item.booking_id : item.lending_id })}
                             className="rounded-xl gap-2 bg-cyan-500 hover:bg-cyan-400 text-white font-bold px-5"
                           >
                             <QrCode size={16} /> Show QR
                           </Button>
                        )}
                        {item.status === 'Approved' && activeTab === 'lendings' && (
                           <Button 
                             onClick={() => handleReturn(item.lending_id)}
                             className="rounded-xl gap-2 bg-emerald-500 hover:bg-emerald-400 text-white font-bold px-5"
                           >
                             <Undo2 size={16} /> Return Now
                           </Button>
                        )}
                        {(item.status === 'Rejected' || item.status === 'Returned') && (
                          <div className="p-2 rounded-lg bg-gray-100 dark:bg-white/5 text-gray-400 dark:text-slate-700">
                            <AlertCircle size={18} />
                          </div>
                        )}
                      </>
                    );
                  })()}
               </div>
            </motion.div>
            )
          ));
          })()}
        </motion.div>
      </AnimatePresence>

      {qrModal && (
        <QRModal type={qrModal.type} id={qrModal.id} onClose={() => setQrModal(null)} />
      )}

      {ratingModal && (
        <RatingModal
          type={ratingModal.type}
          id={ratingModal.id}
          name={ratingModal.name}
          onClose={() => setRatingModal(null)}
          onRated={() => {}}
        />
      )}
    </div>
  );
};

export default MyRequests;
