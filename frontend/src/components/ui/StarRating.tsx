import React from 'react';
import { Star } from 'lucide-react';

interface StarRatingProps {
  rating: number;
  totalRatings?: number;
  size?: number;
  interactive?: boolean;
  onRate?: (rating: number) => void;
  showEmpty?: boolean;
}

const StarRating: React.FC<StarRatingProps> = ({
  rating,
  totalRatings,
  size = 16,
  interactive = false,
  onRate,
  showEmpty = true,
}) => {
  const [hovered, setHovered] = React.useState(0);
  const display = interactive && hovered > 0 ? hovered : rating;

  return (
    <div className="flex items-center gap-1">
      {[1, 2, 3, 4, 5].map((star) => {
        const filled = star <= Math.floor(display);
        const half = !filled && star === Math.ceil(display) && display % 1 >= 0.25;
        return (
          <button
            key={star}
            type="button"
            disabled={!interactive}
            onMouseEnter={() => interactive && setHovered(star)}
            onMouseLeave={() => interactive && setHovered(0)}
            onClick={() => interactive && onRate?.(star)}
            className={`${interactive ? 'cursor-pointer hover:scale-110' : 'cursor-default'} transition-transform`}
          >
            <Star
              size={size}
              className={`${
                filled || half
                  ? 'text-amber-400 fill-amber-400'
                  : showEmpty
                    ? 'text-gray-400 dark:text-slate-600'
                    : 'text-transparent'
              } ${half ? 'opacity-50' : ''}`}
            />
          </button>
        );
      })}
      {totalRatings !== undefined && (
        <span className="text-xs text-gray-400 dark:text-slate-500 ml-1">
          ({totalRatings})
        </span>
      )}
    </div>
  );
};

export default StarRating;
