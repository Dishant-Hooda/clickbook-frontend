import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import { Trash2, Edit3, Images, Plus, Minus, BookOpen } from "lucide-react";

interface Album {
  id: number;
  title: string;
  photos: string[];
  pageCount?: number;
  cover_image?: string;
}

interface CartItemProps {
  album: Album;
  quantity: number;
  isSelected: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onEdit: () => void;
  onQuantityChange: (qty: number) => void;
}

const CartItem = ({
  album,
  quantity,
  isSelected,
  onSelect,
  onDelete,
  onEdit,
  onQuantityChange,
}: CartItemProps) => {
  const coverImage = album.photos?.[0] || null;
  const sides = album.pageCount ?? 0;
  const leaves = Math.ceil(sides / 2);
  const extraLeaves = Math.max(0, leaves - 20);

  return (
    <div
      className={`
        group relative bg-white rounded-2xl border transition-all duration-200
        ${isSelected
          ? "border-[#3DAB5D] shadow-[0_0_0_1px_#3DAB5D33,0_4px_24px_rgba(61,171,93,0.08)]"
          : "border-gray-100 shadow-sm hover:shadow-md hover:border-gray-200"
        }
      `}
    >
      {/* Selection accent bar */}
      {isSelected && (
        <div className="absolute left-0 top-4 bottom-4 w-[3px] bg-[#3DAB5D] rounded-full" />
      )}

      <div className="flex gap-4 p-4 pl-5">
        {/* Checkbox */}
        <div className="flex items-center pt-1">
          <Checkbox
            checked={isSelected}
            onCheckedChange={onSelect}
            className="data-[state=checked]:bg-[#3DAB5D] data-[state=checked]:border-[#3DAB5D]"
          />
        </div>

        {/* Thumbnail */}
        <div className="relative h-[72px] w-[72px] shrink-0 rounded-xl overflow-hidden bg-gray-50 border border-gray-100 shadow-sm">
          {coverImage ? (
            <img
              src={coverImage}
              loading="lazy"
              alt={album.title}
              crossOrigin="anonymous"
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-gray-300">
              <Images className="h-6 w-6" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <h3 className="text-sm font-semibold text-gray-900 leading-snug mb-1 truncate pr-2">
            {album.title}
          </h3>

          {/* Leaf badge */}
          <div className="inline-flex items-center gap-1 mb-3">
            <BookOpen className="h-3 w-3 text-[#3DAB5D]" />
            <span className="text-xs font-medium text-[#3DAB5D]">
              {leaves} {leaves === 1 ? "Leaf" : "Leaves"}
            </span>
            {extraLeaves > 0 && (
              <span className="text-[10px] font-medium text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded-full border border-amber-100">
                +{extraLeaves} extra
              </span>
            )}
          </div>

          {/* Quantity controls */}
          <div className="flex items-center gap-2">
            <button
              className="h-7 w-7 rounded-lg border border-gray-200 flex items-center justify-center text-gray-500 hover:border-gray-300 hover:bg-gray-50 disabled:opacity-30 transition-all"
              onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
              disabled={quantity <= 1}
            >
              <Minus size={12} />
            </button>
            <span className="text-sm font-semibold text-gray-800 w-5 text-center">
              {quantity}
            </span>
            <button
              className="h-7 w-7 rounded-lg border border-gray-200 flex items-center justify-center text-gray-500 hover:border-gray-300 hover:bg-gray-50 transition-all"
              onClick={() => onQuantityChange(quantity + 1)}
            >
              <Plus size={12} />
            </button>
          </div>
        </div>

        {/* Actions */}
        <div className="flex flex-col items-end justify-between gap-2 shrink-0">
          <button
            onClick={onEdit}
            className="flex items-center gap-1.5 text-xs font-medium text-gray-500 hover:text-gray-800 border border-gray-200 hover:border-gray-300 rounded-lg px-2.5 py-1.5 transition-all"
          >
            <Edit3 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Edit</span>
          </button>

          <button
            onClick={onDelete}
            className="flex items-center gap-1.5 text-xs font-medium text-red-400 hover:text-red-600 border border-red-100 hover:border-red-200 hover:bg-red-50 rounded-lg px-2.5 py-1.5 transition-all"
          >
            <Trash2 className="h-3.5 w-3.5" />
            <span className="hidden sm:inline">Remove</span>
          </button>
        </div>
      </div>
    </div>
  );
};

export default CartItem;