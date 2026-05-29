import React, { useState, useEffect } from 'react';
import {
  Monitor,
  Camera,
  Mic,
  Package,
  Search,
  X,
  CheckCircle,
  Cpu,
  ArrowRight,
  Clock,
  Laptop,
  Star
} from 'lucide-react';
import { equipmentApi, lendingApi, penaltyApi, suggestionApi } from '../services/api';
import { Button } from '../components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useRefresh } from '../context/RefreshContext';
import StarRating from '../components/ui/StarRating';
import RatingModal from '../components/ui/RatingModal';

const ICON_MAP: Record<string, any> = {
  Laptop: <Laptop size={24} />,
  Camera: <Camera size={24} />,
  Microphone: <Mic size={24} />,
  Projector: <Package size={24} />,
  Speaker: <Cpu size={24} />,
};

const EquipmentLending: React.FC = () => {
  const [equipment, setEquipment] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [category, setCategory] = useState('All');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<any | null>(null);
  const [form, setForm] = useState({ lending_date: '', start_time: '', end_time: '', purpose: '' });
  const [submitting, setSubmitting] = useState(false);
  const [hasActivePenalties, setHasActivePenalties] = useState(false);
  const [suggestions, setSuggestions] = useState<any>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const [waitlistPosition, setWaitlistPosition] = useState<number | null>(null);
  const [ratingModal, setRatingModal] = useState<any | null>(null);
  const { equipmentKey, refreshUserRequests, refreshAdmin } = useRefresh();

  const today = new Date().toISOString().split('T')[0];

  const fetchEquipment = () => {
    setLoading(true);
    equipmentApi.getAll()
      .then(res => setEquipment(res.data))
      .catch(() => toast.error('Sync failed'))
      .finally(() => setLoading(false));
  };

  const checkPenalties = () => {
    penaltyApi.check()
      .then(res => setHasActivePenalties(res.data.hasActivePenalties))
      .catch(() => {});
  };

  useEffect(() => { fetchEquipment(); }, [equipmentKey]);
  useEffect(() => { checkPenalties(); }, []);

  const categories = ['All', ...Array.from(new Set(equipment.map(e => e.type)))];

  const filtered = equipment.filter(e => {
    const matchCat = category === 'All' || e.type === category;
    const matchSearch = e.name.toLowerCase().includes(search.toLowerCase());
    return matchCat && matchSearch;
  });

  const handleRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (form.end_time <= form.start_time) {
      toast.error('Invalid timeframe');
      return;
    }
    setSubmitting(true);
    try {
      const res = await lendingApi.create({
        equipment_id: modal.equipment_id,
        lending_date: form.lending_date,
        start_time: form.start_time,
        end_time: form.end_time,
        purpose: form.purpose
      });
      if (res.data.autoApproved) {
        toast.success('✅ Auto-approved! Equipment is ready for pickup.');
        refreshAdmin();
      } else {
        toast.success('Equipment requested successfully!');
      }
      setModal(null);
      setForm({ lending_date: '', start_time: '', end_time: '', purpose: '' });
      fetchEquipment();
      refreshUserRequests();
    } catch (err: any) {
      if (err.response?.data?.status === 'waitlisted') {
        const pos = err.response.data.position;
        setWaitlistPosition(pos);
        toast.success(`Slot full. You have been added to the waitlist (position #${pos}).`);
        setSuggestionLoading(true);
        try {
          const sRes = await suggestionApi.getSuggestions({
            equipment_id: modal.equipment_id,
            date: form.lending_date,
            start_time: form.start_time,
            end_time: form.end_time,
            preference: 'same_type'
          });
          setSuggestions(sRes.data);
        } catch { /* ignore */ }
        setSuggestionLoading(false);
      } else {
        toast.error(err.response?.data?.error || 'Request failed');
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 page-enter">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Equipment Depot</h1>
          <p className="text-gray-500 dark:text-slate-400">Borrow cutting-edge tech for your projects.</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <div className="relative group">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500 group-focus-within:text-cyan-400" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="glass-input pl-10 w-full sm:w-64"
              placeholder="    Search gear..."
            />
          </div>
          <div className="flex bg-white/5 p-1 rounded-xl border border-white/10 overflow-x-auto hide-scrollbar">
            {categories.map(c => (
              <button
                key={c}
                onClick={() => setCategory(c)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-widest whitespace-nowrap transition-all
                  ${category === c ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20' : 'text-gray-400 dark:text-slate-500 hover:text-gray-900 dark:hover:text-white'}`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {[1, 2, 3, 4, 5, 6, 7, 8].map(i => <div key={i} className="h-52 rounded-2xl bg-white/5 animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 glass-card border-dashed border-white/10">
          <Package size={48} className="mx-auto text-gray-400 dark:text-slate-700 mb-4" />
          <h3 className="text-lg font-bold text-gray-500 dark:text-slate-400">Inventory empty</h3>
          <p className="text-sm text-gray-400 dark:text-slate-600 mt-1">We couldn't find any equipment matching that search.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
          {filtered.map((item, i) => (
            <motion.div
              key={item.equipment_id}
              initial={{ opacity: 0, scale: 0.95 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ delay: i * 0.03 }}
              className="glass-card group p-5 flex flex-col hover:border-cyan-500/30 transition-all"
            >
              <div className="flex justify-between items-start mb-6">
                <div className="h-12 w-12 rounded-2xl bg-gradient-to-br from-white/5 to-white/10 flex items-center justify-center text-cyan-400 shadow-inner group-hover:scale-110 transition-transform">
                  {ICON_MAP[item.type] || <Package size={24} />}
                </div>
                <span className={`badge ${item.status === 'Available' ? 'badge-available' :
                    item.status === 'Borrowed' ? 'badge-borrowed' : 'badge-rejected'
                  }`}>
                  {item.status}
                </span>
              </div>

              <h3 className="text-base font-bold text-gray-900 dark:text-white group-hover:text-cyan-400 transition-colors mb-1">{item.name}</h3>
              <p className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-600 mb-2">{item.type}</p>
              <div className="mb-4">
                <StarRating rating={item.avgRating || 0} totalRatings={item.totalRatings} size={14} />
              </div>

              <div className="flex gap-2 mt-auto">
                <Button
                  disabled={item.status !== 'Available' || hasActivePenalties}
                  onClick={() => setModal(item)}
                  title={hasActivePenalties ? 'You have overdue items. Please return them first.' : ''}
                  className={`flex-1 h-10 rounded-xl font-bold uppercase tracking-widest text-[10px] transition-all
                    ${item.status === 'Available' && !hasActivePenalties
                      ? 'bg-cyan-500 hover:bg-cyan-400 text-white shadow-lg shadow-cyan-500/10'
                      : 'bg-white/5 text-slate-700 border border-white/5 cursor-not-allowed'}`}
                >
                  {hasActivePenalties ? 'Overdue Items Blocking' : item.status === 'Available' ? 'Request Item' : 'Currently Unavailable'}
                </Button>
                <button
                  onClick={() => setRatingModal({ type: 'equipment', id: item.equipment_id, name: item.name })}
                  className="h-10 w-10 rounded-xl bg-white/5 border border-white/10 hover:bg-amber-500/10 hover:border-amber-500/30 text-gray-400 dark:text-slate-500 hover:text-amber-400 transition-all flex items-center justify-center shrink-0"
                  title="Rate this equipment"
                >
                  <Star size={14} />
                </button>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Lending Modal */}
      <AnimatePresence>
        {modal && (
          <div className="modal-overlay">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="modal-content relative"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-purple-500 to-cyan-500" />

              <div className="flex justify-between items-center mb-8">
                <div className="flex items-center gap-4">
                  <div className="h-10 w-10 rounded-xl bg-cyan-500/10 flex items-center justify-center text-cyan-400">
                    {ICON_MAP[modal.type] || <Package size={20} />}
                  </div>
                  <div>
                    <h2 className="text-xl font-bold text-gray-900 dark:text-white leading-tight">Borrow Item</h2>
                    <p className="text-gray-500 dark:text-slate-400 text-xs font-bold uppercase tracking-widest mt-0.5">{modal.name}</p>
                  </div>
                </div>
                <Button variant="ghost" size="icon" onClick={() => { setModal(null); setWaitlistPosition(null); }} className="rounded-xl hover:bg-gray-100 dark:hover:bg-white/5 text-gray-400 dark:text-slate-500">
                  <X size={20} />
                </Button>
              </div>

              {waitlistPosition && (
                <div className="mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm font-medium text-center">
                  You are position #{waitlistPosition} in the waitlist for this equipment.
                </div>
              )}

              <form onSubmit={handleRequest} className="space-y-5">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1">Date Needed</label>
                  <input type="date" required min={today} value={form.lending_date}
                    onChange={e => setForm({ ...form, lending_date: e.target.value })} className="glass-input h-12" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1 flex items-center gap-2"><Clock size={12} /> From</label>
                    <input type="time" required value={form.start_time}
                      onChange={e => setForm({ ...form, start_time: e.target.value })} className="glass-input h-12" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1 flex items-center gap-2"><Clock size={12} /> Until</label>
                    <input type="time" required value={form.end_time}
                      onChange={e => setForm({ ...form, end_time: e.target.value })} className="glass-input h-12" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1">Lending Purpose</label>
                  <textarea required value={form.purpose}
                    onChange={e => setForm({ ...form, purpose: e.target.value })}
                    className="glass-input resize-none py-4" rows={3} placeholder="What project is this for?" />
                </div>

                <div className="flex gap-4 pt-4">
                  <Button type="button" onClick={() => { setModal(null); setWaitlistPosition(null); }} variant="ghost" className="flex-1 h-12 rounded-xl text-gray-500 dark:text-slate-400">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submitting} className="flex-1 h-12 rounded-xl bg-gradient-to-r from-purple-500 to-cyan-500 hover:opacity-90 text-white font-bold shadow-lg shadow-purple-500/20 transition-all">
                    {submitting ? 'Submitting...' : 'Send Request'}
                  </Button>
                </div>

                {suggestions && !showSuggestions && (
                  <div className="pt-2">
                    <Button
                      type="button"
                      onClick={() => setShowSuggestions(true)}
                      className="w-full h-10 rounded-xl bg-amber-500/10 hover:bg-amber-500/20 text-amber-400 border border-amber-500/20 text-xs font-bold uppercase tracking-widest"
                    >
                      See alternatives
                    </Button>
                  </div>
                )}
              </form>

              {/* Suggestions Modal */}
              {showSuggestions && suggestions && (
                <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: 'rgba(0,0,0,0.6)' }}>
                  <motion.div
                    initial={{ opacity: 0, scale: 0.9, y: 20 }}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    className="modal-content relative max-h-[80vh] overflow-y-auto"
                  >
                    <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-500 to-orange-500" />
                    <div className="flex justify-between items-center mb-6">
                      <h2 className="text-xl font-bold text-gray-900 dark:text-white">Alternative Suggestions</h2>
                      <Button variant="ghost" size="icon" onClick={() => setShowSuggestions(false)} className="rounded-xl hover:bg-gray-100 dark:hover:bg-white/5 text-gray-400 dark:text-slate-500">
                        <X size={20} />
                      </Button>
                    </div>

                    {suggestionLoading && (
                      <div className="text-center py-8 text-gray-400">Loading suggestions...</div>
                    )}

                    {!suggestionLoading && suggestions.alternative_resources?.length === 0 && suggestions.alternative_times?.length === 0 && (
                      <div className="text-center py-8 text-gray-400">No alternatives found.</div>
                    )}

                    {suggestions.alternative_resources?.length > 0 && (
                      <div className="mb-6">
                        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-3">Same-type equipment</h3>
                        <div className="space-y-2">
                          {suggestions.alternative_resources.map((alt: any) => (
                            <button
                              key={alt.equipment_id}
                              onClick={() => {
                                setModal(equipment.find(e => e.equipment_id === alt.equipment_id) || modal);
                                setShowSuggestions(false);
                                setSuggestions(null);
                              }}
                              className="w-full text-left p-4 rounded-xl bg-white/5 hover:bg-cyan-500/10 border border-white/10 hover:border-cyan-500/30 transition-all group"
                            >
                              <div className="flex justify-between items-start">
                                <div>
                                  <p className="font-bold text-gray-900 dark:text-white group-hover:text-cyan-400 transition-colors">{alt.name}</p>
                                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">{alt.type}</p>
                                </div>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-400">{Math.round(alt.confidence * 100)}% match</span>
                              </div>
                              <p className="text-xs text-gray-400 dark:text-slate-500 mt-2">{alt.start_time} &ndash; {alt.end_time}</p>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}

                    {suggestions.alternative_times?.length > 0 && (
                      <div>
                        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-3">Alternative time slots</h3>
                        <div className="space-y-2">
                          {suggestions.alternative_times.map((alt: any, idx: number) => (
                            <button
                              key={idx}
                              onClick={() => {
                                setForm({
                                  ...form,
                                  lending_date: alt.date,
                                  start_time: alt.start_time,
                                  end_time: alt.end_time,
                                });
                                setShowSuggestions(false);
                                setSuggestions(null);
                              }}
                              className="w-full text-left p-4 rounded-xl bg-white/5 hover:bg-cyan-500/10 border border-white/10 hover:border-cyan-500/30 transition-all group"
                            >
                              <div className="flex justify-between items-start">
                                <div>
                                  <p className="font-bold text-gray-900 dark:text-white group-hover:text-cyan-400 transition-colors">
                                    {alt.date} &middot; {alt.start_time} &ndash; {alt.end_time}
                                  </p>
                                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">{alt.date === form.lending_date ? 'Same day' : 'Next available day'}</p>
                                </div>
                                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-amber-500/10 text-amber-400">{Math.round(alt.confidence * 100)}% match</span>
                              </div>
                            </button>
                          ))}
                        </div>
                      </div>
                    )}
                  </motion.div>
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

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

export default EquipmentLending;
