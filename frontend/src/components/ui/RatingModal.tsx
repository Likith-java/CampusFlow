import React, { useState, useEffect } from 'react';
import { Star, X, Send } from 'lucide-react';
import { Button } from './button';
import { motion } from 'framer-motion';
import StarRating from './StarRating';
import { ratingApi } from '../../services/api';
import toast from 'react-hot-toast';

interface RatingModalProps {
  type: 'resource' | 'equipment';
  id: number;
  name: string;
  onClose: () => void;
  onRated: () => void;
}

const RatingModal: React.FC<RatingModalProps> = ({ type, id, name, onClose, onRated }) => {
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [existingRating, setExistingRating] = useState<number | null>(null);

  useEffect(() => {
    ratingApi.get(type, id).then((res) => {
      if (res.data.userRating) {
        setRating(res.data.userRating);
        setExistingRating(res.data.userRating);
        setComment(res.data.userComment || '');
      }
    }).catch(() => {});
  }, [type, id]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      toast.error('Please select a rating.');
      return;
    }
    setSubmitting(true);
    try {
      const body: any = { rating, comment: comment || undefined };
      if (type === 'resource') body.resource_id = id;
      else body.equipment_id = id;

      const res = await ratingApi.submit(body);
      if (res.data.updated) {
        toast.success('Rating updated!');
      } else {
        toast.success('Rating submitted!');
      }
      onRated();
      onClose();
    } catch (err: any) {
      toast.error(err.response?.data?.error || 'Failed to submit rating.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="modal-overlay" onClick={onClose}>
      <motion.div
        initial={{ opacity: 0, scale: 0.9, y: 20 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.9, y: 20 }}
        className="modal-content relative"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-amber-500 to-yellow-500" />
        <div className="flex justify-between items-center mb-6">
          <h2 className="text-xl font-bold text-gray-900 dark:text-white">
            Rate {name}
          </h2>
          <Button variant="ghost" size="icon" onClick={onClose} className="rounded-xl text-gray-400 dark:text-slate-500">
            <X size={20} />
          </Button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-6">
          <div className="p-6 rounded-2xl bg-white/5 border border-white/10">
            <p className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 mb-4 text-center">
              {existingRating ? 'Update your rating' : 'Tap a star to rate'}
            </p>
            <div className="flex justify-center gap-2">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onMouseEnter={() => {}}
                  onClick={() => setRating(star)}
                  className="cursor-pointer hover:scale-110 transition-transform"
                >
                  <Star
                    size={36}
                    className={`${
                      star <= rating
                        ? 'text-amber-400 fill-amber-400 drop-shadow-[0_0_8px_rgba(251,191,36,0.4)]'
                        : 'text-gray-400 dark:text-slate-600'
                    } transition-all`}
                  />
                </button>
              ))}
            </div>
            <div className="flex justify-center mt-3">
              <StarRating rating={rating} size={14} showEmpty={false} />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-gray-400 dark:text-slate-500 ml-1">
              Comment (optional)
            </label>
            <textarea
              value={comment}
              onChange={(e) => setComment(e.target.value)}
              className="glass-input resize-none py-4"
              rows={3}
              placeholder="Share your experience..."
            />
          </div>

          <div className="flex gap-4 pt-2">
            <Button type="button" onClick={onClose} variant="ghost" className="flex-1 h-12 rounded-xl text-gray-500 dark:text-slate-400">
              Cancel
            </Button>
            <Button type="submit" disabled={submitting || rating === 0} className="flex-1 h-12 rounded-xl bg-amber-500 hover:bg-amber-400 text-white font-bold gap-2 shadow-lg shadow-amber-500/20">
              <Send size={16} />
              {submitting ? 'Submitting...' : existingRating ? 'Update Rating' : 'Submit Rating'}
            </Button>
          </div>
        </form>
      </motion.div>
    </div>
  );
};

export default RatingModal;
