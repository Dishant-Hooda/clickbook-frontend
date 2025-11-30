import { Checkbox } from "@/components/ui/checkbox";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Trash2, Edit3, Images, Plus, Minus } from "lucide-react";

interface Album {
  id: number;
  title: string;
  description?: string;
  photoCount: number;
  photos: string[];
  created_at: string;
}

interface CartItemProps {
  album: Album;
  quantity: number;                     // 🔥 NEW
  isSelected: boolean;
  onSelect: () => void;
  onDelete: () => void;
  onEdit: () => void;
  onQuantityChange: (qty: number) => void;  // 🔥 NEW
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

  return (
    <Card className="p-4 shadow-sm hover:shadow-md transition-all rounded-xl bg-white border border-neutral-200">
      <div className="flex gap-4 items-start">
        
        {/* Checkbox */}
        <Checkbox
          checked={isSelected}
          onCheckedChange={onSelect}
          className="mt-2"
        />

        {/* Thumbnail */}
        <div className="h-20 w-20 rounded-md overflow-hidden bg-muted border">
          {coverImage ? (
            <img
              src={coverImage}
              alt={album.title}
              className="h-full w-full object-cover"
            />
          ) : (
            <div className="h-full w-full flex items-center justify-center text-muted-foreground">
              <Images className="h-6 w-6 opacity-50" />
            </div>
          )}
        </div>

        {/* Info */}
        <div className="flex-1">
          <h3 className="text-base font-semibold leading-tight mb-1">
            {album.title}
          </h3>

          <p className="text-xs text-muted-foreground truncate max-w-sm mb-1">
            {album.description || "No description"}
          </p>

          <p className="text-xs font-medium text-primary mb-2">
            {album.photoCount} photos
          </p>

          {/* 🔥 QUANTITY CONTROLS */}
          <div className="flex items-center gap-3 mt-1">
            <button
              className="p-1 border rounded disabled:opacity-30"
              onClick={() => onQuantityChange(Math.max(1, quantity - 1))}
              disabled={quantity <= 1}
            >
              <Minus size={14} />
            </button>

            <span className="text-sm font-semibold">{quantity}</span>

            <button
              className="p-1 border rounded"
              onClick={() => onQuantityChange(quantity + 1)}
            >
              <Plus size={14} />
            </button>
          </div>

        </div>

        {/* Actions */}
        <div className="flex flex-col items-end gap-2">
          <Button
            variant="outline"
            size="sm"
            onClick={onEdit}
            className="text-xs flex gap-1"
          >
            <Edit3 className="h-4 w-4" />
            Edit
          </Button>

          <Button
            variant="destructive"
            size="sm"
            onClick={onDelete}
            className="text-xs flex gap-1"
          >
            <Trash2 className="h-4 w-4" />
            Delete
          </Button>
        </div>

      </div>
    </Card>
  );
};

export default CartItem;
