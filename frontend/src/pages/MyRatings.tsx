import React, { useState, useEffect } from 'react';
import { Star, Trash2, Clock, Package, Calendar } from 'lucide-react';
import { ratingApi } from '../services/api';
import { Button } from '../components/ui/button';
import { motion } from 'framer-motion';
import toast from 'react-hot-toast';
import StarRating from '../components/ui/StarRating';

const MyRatings: React.FC = () => {
  const [ratings, setRatings] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchRatings = () => {
    setLoading(true);
    ratingApi.getUser()
      .then((res) => setRatings(res.data))
      .catch(() => toast.error('Failed to load ratings'))
      .finally(() => setLoading(false));
  };

  useEffect(() => { fetchRatings(); }, []);

  const handleDelete = async (id: number) => {
    try {
      await ratingApi.delete(id);
      toast.success('Rating deleted');
      fetchRatings();
    } catch {
      toast.error('Failed to delete rating');
    }
  };

  return (
    <div className="space-y-8 page-enter">
      <div className="space-y-1">
        <h1 className="text-3xl font-extrabold text-gray-900 dark:text-white tracking-tight">My Ratings</h1>
        <p className="text-gray-500 dark:text-slate-400">All the ratings and reviews you have submitted.</p>
      </div>

      {loading ? (
        [1, 2, 3].map((i) => (
          <div key={i} className="h-24 rounded-2xl bg-white/5 animate-pulse" />
        ))
      ) : ratings.length === 0 ? (
        <div className="py-24 text-center glass-card border-dashed border-white/10">
          <Star size={48} className="mx-auto text-gray-400 dark:text-slate-700 mb-4" />
          <h3 className="text-lg font-bold text-gray-500 dark:text-slate-500">No ratings yet</h3>
          <p className="text-sm text-gray-400 dark:text-slate-600 mt-1">
            Rate a resource or equipment to see it here.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {ratings.map((item, i) => (
            <motion.div
              key={item.rating_id}
              initial={{ opacity: 0, y: 10 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{ delay: i * 0.05 }}
              className="glass-card group p-5 flex flex-col md:flex-row gap-4 md:items-center justify-between border-white/5 hover:border-white/10 transition-colors"
            >
              <div className="flex items-start gap-4 flex-1">
                <div className={`h-12 w-12 rounded-2xl flex items-center justify-center shrink-0 ${
                  item.item_type === 'Resource' ? 'bg-blue-500/10 text-blue-400' : 'bg-purple-500/10 text-purple-400'
                }`}>
                  {item.item_type === 'Resource' ? <Calendar size={22} /> : <Package size={22} />}
                </div>
                <div className="space-y-1">
                  <div className="flex flex-wrap items-center gap-3">
                    <h3 className="text-lg font-bold text-gray-900 dark:text-white leading-none">
                      {item.item_name || 'Unknown'}
                    </h3>
                    <span className="badge badge-pending text-[10px]">{item.item_type}</span>
                  </div>
                  <StarRating rating={item.rating} size={14} showEmpty />
                  {item.comment && (
                    <p className="text-sm text-gray-400 dark:text-slate-500 italic mt-1">
                      &ldquo;{item.comment}&rdquo;
                    </p>
                  )}
                  <p className="text-[10px] text-gray-400 dark:text-slate-600 flex items-center gap-1 mt-1">
                    <Clock size={10} /> {new Date(item.updated_at || item.created_at).toLocaleDateString()}
                  </p>
                </div>
              </div>
              <Button
                variant="ghost"
                onClick={() => handleDelete(item.rating_id)}
                className="rounded-xl gap-2 text-red-500/70 hover:text-red-400 hover:bg-red-400/10 border border-transparent hover:border-red-400/20 px-4 shrink-0"
              >
                <Trash2 size={16} /> Delete
              </Button>
            </motion.div>
          ))}
        </div>
      )}
    </div>
  );
};

export default MyRatings;
