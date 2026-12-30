import { useEffect, useState } from "react";

/**
 * Rotating findings visualization.
 *
 * Cycles through three snapshots pulled from the actual analyses so the
 * hero graphic tells the real story of what the queries produce:
 *   1. Revenue by channel (analysis 04)
 *   2. Conversion funnel (analysis 02)
 *   3. RFM segments      (analysis 05)
 *
 * Each view crossfades, bars fill with stagger, and a dot indicator at
 * the bottom shows which view is currently active.
 */
type BarItem = { label: string; value: number; display: string };
type View = {
  id: string;
  title: string;
  items: BarItem[];
  footnote: string;
};

const VIEWS: View[] = [
  {
    id: "channels",
    title: "Revenue by channel",
    items: [
      { label: "Electronics", value: 106776, display: "$106.8k" },
      { label: "Home & Garden", value: 104154, display: "$104.2k" },
      { label: "Sports", value: 101210, display: "$101.2k" },
      { label: "Groceries", value: 96969, display: "$97.0k" },
      { label: "Clothing", value: 83240, display: "$83.2k" },
    ],
    footnote: "analysis 04 · campaign ROI",
  },
  {
    id: "funnel",
    title: "Conversion funnel",
    items: [
      { label: "All Users", value: 1000, display: "1,000" },
      { label: "Engaged", value: 608, display: "608" },
      { label: "Active Buyers", value: 461, display: "461" },
      { label: "High-Value", value: 424, display: "424" },
    ],
    footnote: "analysis 02 · funnel conversion",
  },
  {
    id: "rfm",
    title: "RFM segments",
    items: [
      { label: "Mid Value", value: 467, display: "467" },
      { label: "High Value", value: 379, display: "379" },
      { label: "Low Value", value: 154, display: "154" },
    ],
    footnote: "analysis 05 · RFM segmentation",
  },
];

const ROTATE_MS = 5200;

export default function HeroVisual() {
  const [idx, setIdx] = useState(0);

  useEffect(() => {
    const id = setInterval(
      () => setIdx((i) => (i + 1) % VIEWS.length),
      ROTATE_MS,
    );
    return () => clearInterval(id);
  }, []);

  const view = VIEWS[idx];
  const max = Math.max(...view.items.map((i) => i.value));

  return (
    <div className="relative aspect-[4/5] w-full max-w-md mx-auto md:mx-0 md:ml-auto rounded-2xl overflow-hidden border border-[color:var(--color-line)] bg-[color:var(--color-surface)]">
      {/* Subtle gradient wash */}
      <div
        className="absolute inset-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(120% 80% at 80% 15%, rgba(194,91,63,0.10), transparent 60%), radial-gradient(90% 60% at 20% 95%, rgba(31,29,26,0.05), transparent 60%)",
        }}
      />

      {/* Top label */}
      <div className="absolute top-5 left-5 right-5 text-[10px] tracking-[0.25em] uppercase text-[color:var(--color-muted)]">
        <span key={`label-${view.id}`} className="hv-label-fade inline-block">
          {view.title}
        </span>
      </div>

      {/* Bar chart — keyed on view so it remounts and re-animates */}
      <div
        key={view.id}
        className="absolute inset-x-0 top-16 bottom-16 px-6 flex flex-col justify-center gap-3"
      >
        {view.items.map((item, i) => (
          <div
            key={item.label}
            className="hv-row flex items-center gap-3"
            style={{ animationDelay: `${i * 70}ms` }}
          >
            <div className="w-[38%] text-[11px] text-[color:var(--color-ink)]/90 truncate">
              {item.label}
            </div>
            <div className="flex-1 h-5 bg-[color:var(--color-bg)]/70 rounded overflow-hidden relative">
              <div
                className="hv-bar-fill absolute inset-y-0 left-0 bg-[color:var(--color-accent)]/85 rounded"
                style={{
                  width: `${(item.value / max) * 100}%`,
                  animationDelay: `${i * 90 + 100}ms`,
                }}
              />
            </div>
            <div className="w-[20%] mono text-[11px] text-[color:var(--color-muted)] text-right tabular-nums">
              {item.display}
            </div>
          </div>
        ))}
      </div>

      {/* Footnote (query reference) */}
      <div className="absolute bottom-10 left-5 right-5 text-[9px] mono tracking-[0.15em] uppercase text-[color:var(--color-muted)] text-right">
        <span key={`fn-${view.id}`} className="hv-label-fade">
          {view.footnote}
        </span>
      </div>

      {/* View indicator dots */}
      <div className="absolute bottom-4 left-0 right-0 flex justify-center gap-2">
        {VIEWS.map((v, i) => (
          <button
            key={v.id}
            type="button"
            onClick={() => setIdx(i)}
            aria-label={`Show ${v.title}`}
            className={`h-1.5 rounded-full transition-all duration-500 cursor-pointer ${
              i === idx
                ? "w-6 bg-[color:var(--color-accent)]"
                : "w-1.5 bg-[color:var(--color-line)] hover:bg-[color:var(--color-muted)]"
            }`}
          />
        ))}
      </div>
    </div>
  );
}
