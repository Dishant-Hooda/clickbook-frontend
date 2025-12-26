type SnapLinesProps = {
  snapX: boolean;
  snapY: boolean;
};

export default function SnapLines({ snapX, snapY }: SnapLinesProps) {
  return (
    <>
      {/* Vertical center line */}
      {snapX && (
        <div className="absolute inset-y-0 left-1/2 w-px bg-pink-500 pointer-events-none z-50" />
      )}

      {/* Horizontal center line */}
      {snapY && (
        <div className="absolute inset-x-0 top-1/2 h-px bg-pink-500 pointer-events-none z-50" />
      )}
    </>
  );
}
