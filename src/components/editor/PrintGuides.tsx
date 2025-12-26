type Props = {
  show?: boolean;
  bleedPct?: number; // default 4%
  safePct?: number;  // default 10%
};

export default function PrintGuides({
  show = true,
  bleedPct = 4,
  safePct = 10,
}: Props) {
  if (!show) return null;

  return (
    <div className="pointer-events-none absolute inset-0 z-20">
      {/* BLEED */}
      <div
        className="absolute inset-0 border border-red-500/60"
        style={{
          inset: `${bleedPct}%`,
        }}
      />

      {/* SAFE AREA */}
      <div
        className="absolute inset-0 border border-yellow-400/70 border-dashed"
        style={{
          inset: `${safePct}%`,
        }}
      />
    </div>
  );
}
