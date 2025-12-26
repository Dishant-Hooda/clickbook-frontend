// src/hooks/useUndoRedo.ts
import { useCallback, useState } from "react";

export function useUndoRedo<T>(initialPresent: T) {
  const [past, setPast] = useState<T[]>([]);
  const [present, setPresent] = useState<T>(initialPresent);
  const [future, setFuture] = useState<T[]>([]);

  const set = useCallback((newPresent: T) => {
    setPast((prev) => [...prev, present]);
    setPresent(newPresent);
    setFuture([]);
  }, [present]);

  const undo = useCallback(() => {
    setPast((prev) => {
      if (prev.length === 0) return prev;

      const previous = prev[prev.length - 1];
      setFuture((f) => [present, ...f]);
      setPresent(previous);

      return prev.slice(0, prev.length - 1);
    });
  }, [present]);

  const redo = useCallback(() => {
    setFuture((prev) => {
      if (prev.length === 0) return prev;

      const next = prev[0];
      setPast((p) => [...p, present]);
      setPresent(next);

      return prev.slice(1);
    });
  }, [present]);

  const reset = useCallback((newPresent: T) => {
    setPast([]);
    setFuture([]);
    setPresent(newPresent);
  }, []);

  return {
    past,
    present,
    future,
    set,
    undo,
    redo,
    reset,
    canUndo: past.length > 0,
    canRedo: future.length > 0,
  };
}
