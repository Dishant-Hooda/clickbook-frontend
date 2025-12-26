import {
  ArrowLeft,
  Save,
  Undo2,
  Redo2,
  MoreVertical,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";

type Props = {
  albumTitle?: string;
  pageNumber: number;
  layoutLabel: string;
  canUndo: boolean;
  canRedo: boolean;
  saving: boolean;
  hasUnsavedChanges: boolean;
  showGuides: boolean;
  snapEnabled: boolean;
  onBack: () => void;
  onUndo: () => void;
  onRedo: () => void;
  onToggleGuides: () => void;
  onToggleSnap: () => void;
  onSave: () => void;
};

export function PageEditorHeader({
  albumTitle,
  pageNumber,
  layoutLabel,
  canUndo,
  canRedo,
  saving,
  hasUnsavedChanges,
  showGuides,
  snapEnabled,
  onBack,
  onUndo,
  onRedo,
  onToggleGuides,
  onToggleSnap,
  onSave,
}: Props) {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/80 backdrop-blur">
      <div className="mx-auto max-w-7xl px-3 py-2">
        {/* Top row */}
        <div className="flex items-center justify-between gap-2">
          {/* Left */}
          <div className="flex items-center gap-2 min-w-0">
            <Button
              variant="ghost"
              size="icon"
              onClick={onBack}
              className="shrink-0"
            >
              <ArrowLeft className="h-4 w-4" />
            </Button>

            <div className="min-w-0">
              <h1 className="truncate text-sm font-semibold sm:text-base">
                {albumTitle || "Album"} — Page {pageNumber}
              </h1>
              <p className="truncate text-xs text-muted-foreground">
                {layoutLabel}
              </p>
            </div>
          </div>

          {/* Right */}
          <div className="flex items-center gap-1">
            {/* Desktop actions */}
            <div className="hidden sm:flex items-center gap-1">
              <Button
                variant="outline"
                size="icon"
                onClick={onUndo}
                disabled={!canUndo}
              >
                <Undo2 className="h-4 w-4" />
              </Button>

              <Button
                variant="outline"
                size="icon"
                onClick={onRedo}
                disabled={!canRedo}
              >
                <Redo2 className="h-4 w-4" />
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={onToggleGuides}
                className="gap-2"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    showGuides ? "bg-primary" : "bg-muted-foreground/40"
                  }`}
                />
                Guides
              </Button>

              <Button
                variant="outline"
                size="sm"
                onClick={onToggleSnap}
                className="gap-2"
              >
                <span
                  className={`h-2 w-2 rounded-full ${
                    snapEnabled ? "bg-muted-foreground/40" :  "bg-red-500"
                  }`}
                />
                Snap
              </Button>
            </div>

            {/* Mobile menu */}
            <div className="sm:hidden">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button variant="outline" size="icon">
                    <MoreVertical className="h-4 w-4" />
                  </Button>
                </DropdownMenuTrigger>

                <DropdownMenuContent align="end">
                  <DropdownMenuItem onClick={onUndo} disabled={!canUndo}>
                    Undo
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onRedo} disabled={!canRedo}>
                    Redo
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onToggleGuides}>
                    {showGuides ? "Hide" : "Show"} Guides
                  </DropdownMenuItem>
                  <DropdownMenuItem onClick={onToggleSnap}>
                    {snapEnabled ? "Disable" : "Enable"} Snapping
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Save */}
            <div className="relative">
              <Button
                size="sm"
                onClick={onSave}
                disabled={saving}
                className="ml-1"
              >
                <Save className="mr-1 h-4 w-4" />
                {saving ? "Saving…" : "Save"}
              </Button>

              {hasUnsavedChanges && (
                <span className="absolute -top-1 -right-1 h-2.5 w-2.5 rounded-full bg-red-500 ring-2 ring-background" />
              )}
            </div>
          </div>
        </div>
      </div>
    </header>
  );
}
