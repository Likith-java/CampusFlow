import React, { useState, useEffect } from 'react';
import {
  Search,
  Users,
  MapPin,
  Calendar,
  X,
  CheckCircle,
  Clock,
  ArrowRight,
  Filter,
  Info,
  Repeat,
  Star
} from 'lucide-react';
import { resourceApi, bookingApi, suggestionApi, ratingApi } from '../services/api';
import { Button } from '../components/ui/button';
import { motion, AnimatePresence } from 'framer-motion';
import toast from 'react-hot-toast';
import { useRefresh } from '../context/RefreshContext';
import StarRating from '../components/ui/StarRating';
import RatingModal from '../components/ui/RatingModal';

const BookResource: React.FC = () => {
  const [resources, setResources] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedType, setSelectedType] = useState('All');
  const [search, setSearch] = useState('');
  const [modal, setModal] = useState<any | null>(null);
  const [form, setForm] = useState({ booking_date: '', start_time: '', end_time: '', purpose: '' });
  const [recurring, setRecurring] = useState(false);
  const [recurrenceType, setRecurrenceType] = useState<'weekly' | 'daily' | 'weekdays'>('weekly');
  const [weekdays, setWeekdays] = useState<string[]>([]);
  const [endDate, setEndDate] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [suggestions, setSuggestions] = useState<any>(null);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [suggestionLoading, setSuggestionLoading] = useState(false);
  const [waitlistPosition, setWaitlistPosition] = useState<number | null>(null);
  const [ratingModal, setRatingModal] = useState<any | null>(null);
  const [ratingRefreshKey, setRatingRefreshKey] = useState(0);
  const { resourceKey, refreshUserRequests, refreshAdmin } = useRefresh();

  const types = ['All', 'Lab', 'Seminar Hall', 'Project Room', 'Conference Room'];
  const today = new Date().toISOString().split('T')[0];

  useEffect(() => {
    resourceApi.getAll()
      .then(res => setResources(res.data))
      .catch(() => toast.error('Connection failed'))
      .finally(() => setLoading(false));
  }, [resourceKey]);

  const filtered = resources.filter(r => {
    const matchType = selectedType === 'All' || r.type === selectedType;
    const matchSearch = r.name.toLowerCase().includes(search.toLowerCase()) ||
      (r.location || '').toLowerCase().includes(search.toLowerCase());
    return matchType && matchSearch;
  });

  const handleBook = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!modal) return;
    if (form.end_time <= form.start_time) {
      toast.error('Invalid time range');
      return;
    }
    setSubmitting(true);
    try {
      if (recurring) {
        const res = await bookingApi.createRecurring({
          resource_id: modal.resource_id,
          start_date: form.booking_date,
          end_date: endDate,
          start_time: form.start_time,
          end_time: form.end_time,
          recurrence: recurrenceType,
          weekdays: recurrenceType === 'weekly' ? weekdays : undefined,
          purpose: form.purpose
        });
        toast.success(`✅ ${res.data.count} recurring bookings created!`);
      } else {
        const res = await bookingApi.create({
          resource_id: modal.resource_id,
          booking_date: form.booking_date,
          start_time: form.start_time,
          end_time: form.end_time,
          purpose: form.purpose
        });
        if (res.data.autoApproved) {
          toast.success('✅ Auto-approved! Your booking is confirmed.');
          refreshAdmin();
        } else {
          toast.success('Booking requested! Check My Activity.');
        }
      }
      setModal(null);
      setForm({ booking_date: '', start_time: '', end_time: '', purpose: '' });
      setRecurring(false);
      setEndDate('');
      setWeekdays([]);
      refreshUserRequests();
    } catch (err: any) {
        if (err.response?.data?.status === 'waitlisted') {
          const pos = err.response.data.position;
          setWaitlistPosition(pos);
          toast.success(`Slot full. You have been added to the waitlist (position #${pos}).`);
          setSuggestionLoading(true);
          try {
            const sRes = await suggestionApi.getSuggestions({
              resource_id: modal.resource_id,
              date: form.booking_date,
              start_time: form.start_time,
              end_time: form.end_time,
              preference: 'same_type'
            });
            setSuggestions(sRes.data);
          } catch { /* ignore */ }
          setSuggestionLoading(false);
        } else {
          toast.error(err.response?.data?.error || 'Booking failed');
        }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-8 page-enter">
      {/* Header & Controls */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
        <div className="space-y-1">
          <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">Resource Catalog</h1>
          <p className="text-gray-500 dark:text-slate-400">Discover and book specialized campus spaces.</p>
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full md:w-auto">
          <div className="relative group">
            <Search size={18} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 dark:text-slate-500 group-focus-within:text-cyan-400 transition-colors" />
            <input
              value={search}
              onChange={e => setSearch(e.target.value)}
              className="glass-input pl-10 w-full sm:w-64"
              placeholder="    Search by Name or Venue..."
            />
          </div>
          <div className="flex bg-white/5 p-1 rounded-xl border border-white/10">
            {types.map(t => (
              <button
                key={t}
                onClick={() => setSelectedType(t)}
                className={`px-4 py-1.5 rounded-lg text-xs font-bold uppercase tracking-widest transition-all
                  ${selectedType === t ? 'bg-cyan-500 text-white shadow-lg shadow-cyan-500/20' : 'text-gray-400 dark:text-slate-500 hover:text-gray-900 dark:hover:text-white'}`}
              >
                {t}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {[1, 2, 3, 4, 5, 6].map(i => <div key={i} className="h-64 rounded-2xl bg-white/5 animate-pulse" />)}
        </div>
      ) : filtered.length === 0 ? (
        <div className="text-center py-20 glass-card border-dashed border-white/10">
          <Info size={48} className="mx-auto text-gray-400 dark:text-slate-700 mb-4" />
          <h3 className="text-lg font-bold text-gray-500 dark:text-slate-400">No resources found</h3>
          <p className="text-sm text-gray-400 dark:text-slate-600 mt-1">Try adjusting your filters or search query.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8">
          {filtered.map((r, i) => (
            <motion.div
              key={r.resource_id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass-card group overflow-hidden flex flex-col hover:border-cyan-500/40 transition-colors"
            >
              <div className={`h-3 bg-gradient-to-r ${r.type === 'Lab' ? 'from-blue-600 to-cyan-500' : 'from-purple-600 to-pink-500'}`} />
              <div className="p-6 flex flex-col flex-1">
                <div className="flex items-start justify-between mb-4">
                  <div>
                    <span className={`text-[10px] font-bold uppercase tracking-[0.2em] px-2 py-1 rounded bg-white/5 mb-2 inline-block
                      ${r.type === 'Lab' ? 'text-cyan-400' : 'text-purple-400'}`}>
                      {r.type}
                    </span>
                    <h3 className="text-xl font-bold text-gray-900 dark:text-white group-hover:text-cyan-400 transition-colors">{r.name}</h3>
                  </div>
                  <div className="flex items-center gap-2">
                    {r.status === 'maintenance' && (
                      <span className="badge badge-rejected">Maintenance</span>
                    )}
                    <div className="p-2 rounded-xl bg-gray-100 dark:bg-white/5 text-gray-400 dark:text-slate-500 group-hover:text-cyan-400 group-hover:bg-cyan-500/10 transition-all">
                      <Calendar size={20} />
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 mb-4 flex-1">
                  <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-slate-400">
                    <Users size={16} className="text-gray-400 dark:text-slate-600" />
                    <span>Capacity: <span className="text-gray-900 dark:text-white font-semibold">{r.capacity}</span> People</span>
                  </div>
                  <div className="flex items-center gap-3 text-sm text-gray-500 dark:text-slate-400">
                    <MapPin size={16} className="text-gray-400 dark:text-slate-600" />
                    <span>{r.location}</span>
                  </div>
                  <div className="flex items-center gap-2 pt-1">
                    <StarRating rating={r.avgRating || 0} totalRatings={r.totalRatings} size={14} />
                  </div>
                </div>

                <div className="flex gap-2">
                  <Button
                    disabled={r.status === 'maintenance'}
                    onClick={() => setModal(r)}
                    className={`flex-1 h-11 rounded-xl transition-all group/btn ${
                      r.status === 'maintenance'
                        ? 'bg-white/5 text-slate-700 border border-white/5 cursor-not-allowed'
                        : 'bg-gray-100 dark:bg-white/5 border border-gray-200 dark:border-white/10 text-gray-700 dark:text-white hover:bg-cyan-500 hover:text-white hover:border-cyan-500'
                    }`}
                  >
                    {r.status === 'maintenance' ? 'Unavailable' : 'Configure Reservation'} <ArrowRight size={16} className="ml-2 group-hover/btn:translate-x-1 transition-transform" />
                  </Button>
                  <button
                    onClick={() => setRatingModal({ type: 'resource', id: r.resource_id, name: r.name })}
                    className="h-11 w-11 rounded-xl bg-white/5 border border-white/10 hover:bg-amber-500/10 hover:border-amber-500/30 text-gray-400 dark:text-slate-500 hover:text-amber-400 transition-all flex items-center justify-center shrink-0"
                    title="Rate this resource"
                  >
                    <Star size={16} />
                  </button>
                </div>
              </div>
            </motion.div>
          ))}
        </div>
      )}

      {/* Booking Modal */}
      <AnimatePresence>
        {modal && (
          <div className="modal-overlay">
            <motion.div
              initial={{ opacity: 0, scale: 0.9, y: 20 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.9, y: 20 }}
              className="modal-content relative group"
            >
              <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-cyan-500 to-blue-600" />

              <div className="flex justify-between items-center mb-8">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900 dark:text-white">Book {modal.name}</h2>
                  <p className="text-gray-500 dark:text-slate-400 text-sm mt-1">{modal.type} • {modal.location}</p>
                </div>
                  <Button variant="ghost" size="icon" onClick={() => { setModal(null); setWaitlistPosition(null); }} className="rounded-xl hover:bg-gray-100 dark:hover:bg-white/5 text-gray-400 dark:text-slate-500">
                  <X size={20} />
                </Button>
              </div>

              {waitlistPosition && (
                <div className="mb-6 p-4 rounded-xl bg-amber-500/10 border border-amber-500/20 text-amber-400 text-sm font-medium text-center">
                  You are position #{waitlistPosition} in the waitlist for this resource.
                </div>
              )}

              <form onSubmit={handleBook} className="space-y-6">
                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1">Event Date</label>
                  <input type="date" required min={today} value={form.booking_date}
                    onChange={e => setForm({ ...form, booking_date: e.target.value })} className="glass-input h-12" />
                </div>

                <div className="grid grid-cols-2 gap-4">
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1 flex items-center gap-2"><Clock size={12} /> Start</label>
                    <input type="time" required value={form.start_time}
                      onChange={e => setForm({ ...form, start_time: e.target.value })} className="glass-input h-12" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1 flex items-center gap-2"><Clock size={12} /> End</label>
                    <input type="time" required value={form.end_time}
                      onChange={e => setForm({ ...form, end_time: e.target.value })} className="glass-input h-12" />
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1">Purpose of Booking</label>
                  <textarea required value={form.purpose}
                    onChange={e => setForm({ ...form, purpose: e.target.value })}
                    className="glass-input resize-none py-4" rows={3} placeholder="Describe your activity..." />
                </div>

                <div className="flex gap-4 pt-4">
                  <Button type="button" onClick={() => { setModal(null); setWaitlistPosition(null); }} variant="ghost" className="flex-1 h-12 rounded-xl text-gray-500 dark:text-slate-400">
                    Cancel
                  </Button>
                  <Button type="submit" disabled={submitting} className="flex-1 h-12 rounded-xl bg-cyan-500 hover:bg-cyan-400 text-white font-bold shadow-lg shadow-cyan-500/20 transition-all active:scale-95">
                    {submitting ? 'Processing...' : 'Confirm Booking'}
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
                        <h3 className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-3">Same-type resources</h3>
                        <div className="space-y-2">
                          {suggestions.alternative_resources.map((alt: any) => (
                            <button
                              key={alt.resource_id}
                              onClick={() => {
                                setModal(resources.find(r => r.resource_id === alt.resource_id) || modal);
                                setShowSuggestions(false);
                                setSuggestions(null);
                              }}
                              className="w-full text-left p-4 rounded-xl bg-white/5 hover:bg-cyan-500/10 border border-white/10 hover:border-cyan-500/30 transition-all group"
                            >
                              <div className="flex justify-between items-start">
                                <div>
                                  <p className="font-bold text-gray-900 dark:text-white group-hover:text-cyan-400 transition-colors">{alt.name}</p>
                                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">{alt.type} &middot; Capacity {alt.capacity}</p>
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
                                  booking_date: alt.date,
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
                                  <p className="text-xs text-gray-500 dark:text-slate-400 mt-1">{alt.date === form.booking_date ? 'Same day' : 'Next available day'}</p>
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
          onRated={() => setRatingRefreshKey(k => k + 1)}
        />
      )}
    </div>
  );
};

export default BookResource;
