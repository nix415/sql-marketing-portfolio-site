import { useMemo, useState, type ReactNode } from "react";
import { RotateCcw } from "lucide-react";
import rawCustomers from "../data/customers.json";
import {
  AGE_GROUPS,
  CHANNELS,
  GENDERS,
  INCOME_TIERS,
  NO_FILTERS,
  RFM_TIERS,
  applyFilters,
  byChannel,
  byIncomeTier,
  funnel,
  parseCustomers,
  ratio,
  retention,
  rfmByChannel,
  summary,
  type Filters,
} from "../lib/dashboard";

const CUSTOMERS = parseCustomers(rawCustomers);
const SMALL_SAMPLE = 50;

const count = (n: number) => n.toLocaleString("en-US");
const pct = (n: number, digits = 1) => `${(n * 100).toFixed(digits)}%`;
const usd = (n: number) => `$${Math.round(n).toLocaleString("en-US")}`;
const usdK = (n: number) => (n >= 1000 ? `$${(n / 1000).toFixed(1)}k` : usd(n));

export default function Dashboard() {
  const [filters, setFilters] = useState<Filters>(NO_FILTERS);
  const [revenueView, setRevenueView] = useState<"channel" | "income">(
    "channel",
  );

  const data = useMemo(() => {
    const rows = applyFilters(CUSTOMERS, filters);
    // Channel comparisons keep every channel visible and highlight the
    // selected one, so they ignore the channel filter.
    const allChannels = applyFilters(CUSTOMERS, { ...filters, channel: null });
    return {
      summary: summary(rows),
      funnel: funnel(rows),
      retention: retention(rows),
      income: byIncomeTier(rows),
      channels: byChannel(allChannels),
      channelTotal: allChannels.length,
      rfm: rfmByChannel(allChannels),
    };
  }, [filters]);

  const isFiltered = Object.values(filters).some((v) => v !== null);
  const toggleChannel = (i: number) =>
    setFilters((f) => ({ ...f, channel: f.channel === i ? null : i }));

  const total = data.summary.customers;
  const drops = data.funnel
    .slice(1)
    .map((stage, i) => 1 - ratio(stage.count, data.funnel[i].count));
  const worst = drops.indexOf(Math.max(...drops));
  const maxChannel = Math.max(...data.channels.map((c) => c.customers), 1);

  const revenueRows =
    revenueView === "channel"
      ? data.channels.map((g, i) => ({ ...g, label: CHANNELS[i] as string }))
      : data.income.map((g, i) => ({ ...g, label: INCOME_TIERS[i] as string }));
  const maxRevenue = Math.max(...revenueRows.map((r) => r.revenue), 1);

  return (
    <div className="space-y-4 md:space-y-5">
      {/* Filters */}
      <div className="rounded-2xl border border-[color:var(--color-line)] bg-[color:var(--color-surface)]/50 p-5 md:p-6">
        <div className="flex flex-col lg:flex-row lg:flex-wrap gap-x-10 gap-y-5">
          <FilterGroup
            label="Channel"
            options={CHANNELS}
            value={filters.channel}
            onChange={(channel) => setFilters((f) => ({ ...f, channel }))}
          />
          <FilterGroup
            label="Gender"
            options={GENDERS}
            value={filters.gender}
            onChange={(gender) => setFilters((f) => ({ ...f, gender }))}
          />
          <FilterGroup
            label="Age"
            options={AGE_GROUPS}
            value={filters.age}
            onChange={(age) => setFilters((f) => ({ ...f, age }))}
          />
        </div>
        <div className="mt-5 pt-4 border-t border-[color:var(--color-line)] flex flex-wrap items-center justify-between gap-3 min-h-11 text-xs text-[color:var(--color-muted)]">
          <p aria-live="polite">
            Showing {count(total)} of {count(CUSTOMERS.length)} customers
            {total < SMALL_SAMPLE && " · small sample, read rates with care"}
          </p>
          {isFiltered && (
            <button
              type="button"
              onClick={() => setFilters(NO_FILTERS)}
              className="press inline-flex items-center gap-1.5 text-[color:var(--color-accent)] hover:underline cursor-pointer"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Reset filters
            </button>
          )}
        </div>
      </div>

      {/* Headline metrics */}
      <dl className="grid grid-cols-2 lg:grid-cols-5 gap-px rounded-2xl overflow-hidden border border-[color:var(--color-line)] bg-[color:var(--color-line)]">
        <Metric label="Customers" value={count(total)} />
        <Metric label="Last-order revenue" value={usdK(data.summary.revenue)} />
        <Metric label="Avg order value" value={usd(data.summary.aov)} />
        <Metric label="Retained" value={pct(data.summary.retained)} />
        <Metric
          label="High-value (RFM)"
          value={pct(data.summary.highValue)}
          className="col-span-2 lg:col-span-1"
        />
      </dl>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 md:gap-5">
        <Panel
          number="01"
          title="Channel mix"
          note="Customers by preferred category. Select a bar to filter everything."
        >
          <div className="space-y-1">
            {data.channels.map((g, i) => (
              <button
                key={CHANNELS[i]}
                type="button"
                onClick={() => toggleChannel(i)}
                aria-pressed={filters.channel === i}
                className="w-[calc(100%+1rem)] text-left rounded-md px-2 -mx-2 py-1.5 cursor-pointer hover:bg-[color:var(--color-surface)]"
              >
                <BarRow
                  label={CHANNELS[i]}
                  fill={g.customers / maxChannel}
                  value={count(g.customers)}
                  detail={pct(ratio(g.customers, data.channelTotal))}
                  dimmed={filters.channel !== null && filters.channel !== i}
                />
              </button>
            ))}
          </div>
        </Panel>

        <Panel
          number="02"
          title="Conversion funnel"
          note={
            total === 0
              ? "No customers match these filters."
              : `Biggest leak: ${data.funnel[worst].label} → ${data.funnel[worst + 1].label}, losing ${pct(drops[worst])}.`
          }
        >
          <div className="space-y-4">
            {data.funnel.map((stage, i) => (
              <div key={stage.label}>
                <BarRow
                  label={stage.label}
                  fill={ratio(stage.count, total)}
                  value={count(stage.count)}
                  detail={pct(ratio(stage.count, total))}
                />
                <p className="mt-1 text-[11px] text-[color:var(--color-muted)]">
                  {stage.rule}
                  {i > 0 && (
                    <span
                      className={
                        i - 1 === worst && total > 0
                          ? "text-[color:var(--color-accent)] font-medium"
                          : ""
                      }
                    >
                      {" "}
                      · {pct(drops[i - 1])} drop-off
                    </span>
                  )}
                </p>
              </div>
            ))}
          </div>
        </Panel>

        <Panel
          number="03"
          title="Retention by cohort"
          note="Share of each membership-year cohort with 20+ purchases in the last year."
        >
          <ol className="flex items-end gap-1.5 sm:gap-2 h-52">
            {data.retention.map((c) => (
              <li
                key={c.year}
                className="flex-1 h-full flex flex-col justify-end"
                title={`Year ${c.year}: ${c.retained} of ${c.size} retained`}
              >
                <span className="mono text-[10px] text-center text-[color:var(--color-muted)] mb-1">
                  {c.size === 0 ? "–" : pct(c.rate, 0)}
                </span>
                <div
                  className="rounded-t bg-[color:var(--color-accent)]/85 transition-[height] duration-500"
                  style={{ height: `${c.rate * 78}%` }}
                />
                <span className="mono text-[10px] text-center pt-1.5 border-t border-[color:var(--color-line)]">
                  <span className="sr-only">Year </span>
                  {c.year}
                </span>
              </li>
            ))}
          </ol>
          <p className="mt-2 text-[11px] text-center text-[color:var(--color-muted)]">
            Years as a member
          </p>
        </Panel>

        <Panel
          number="04"
          title="Revenue"
          note="Sum of each customer's last order, with average order value alongside."
          action={
            <div className="flex gap-1.5" role="group" aria-label="Revenue view">
              <Pill
                active={revenueView === "channel"}
                onClick={() => setRevenueView("channel")}
              >
                Channel
              </Pill>
              <Pill
                active={revenueView === "income"}
                onClick={() => setRevenueView("income")}
              >
                Income
              </Pill>
            </div>
          }
        >
          <div className="space-y-4">
            {revenueRows.map((r, i) => (
              <BarRow
                key={r.label}
                label={r.label}
                fill={r.revenue / maxRevenue}
                value={usdK(r.revenue)}
                detail={`${usd(r.aov)} avg`}
                dimmed={
                  revenueView === "channel" &&
                  filters.channel !== null &&
                  filters.channel !== i
                }
              />
            ))}
          </div>
        </Panel>

        <Panel
          number="05"
          title="RFM value tiers by channel"
          note="How each channel's customers split across value tiers. Tiers are scored on the full customer base."
          className="lg:col-span-2"
        >
          <table className="w-full table-fixed border-separate border-spacing-1 text-xs">
            <thead>
              <tr className="text-[color:var(--color-muted)]">
                <th scope="col" className="w-[30%] text-left font-normal pb-1">
                  Channel
                </th>
                {RFM_TIERS.map((t) => (
                  <th key={t} scope="col" className="font-normal pb-1">
                    {t}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody>
              {data.rfm.map((tiers, i) => {
                const size = data.channels[i].customers;
                const dimmed =
                  filters.channel !== null && filters.channel !== i;
                return (
                  <tr
                    key={CHANNELS[i]}
                    className={`transition-opacity ${dimmed ? "opacity-35" : ""}`}
                  >
                    <th scope="row" className="text-left font-normal pr-2">
                      {CHANNELS[i]}
                    </th>
                    {tiers.map((n, t) => {
                      const share = ratio(n, size);
                      return (
                        <td
                          key={RFM_TIERS[t]}
                          className="rounded-md text-center py-2.5"
                          style={{
                            background: `color-mix(in srgb, var(--color-accent) ${Math.round(share * 75)}%, var(--color-bg))`,
                          }}
                        >
                          <span className="mono font-medium">
                            {pct(share, 0)}
                          </span>
                          <span className="mono hidden sm:inline">
                            {" "}
                            ({count(n)})
                          </span>
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </Panel>
      </div>

      <p className="text-xs leading-relaxed text-[color:var(--color-muted)]">
        Computed live from all 1,000 rows of the{" "}
        <a
          href="https://www.kaggle.com/datasets/fahmidachowdhury/customer-segmentation-data-for-marketing-analysis"
          target="_blank"
          rel="noopener noreferrer"
          className="text-[color:var(--color-accent)] hover:underline"
        >
          Kaggle dataset
        </a>
        , using the same definitions as the SQL above. The data is synthetic, so
        treat differences between segments as a demonstration of method.
      </p>
    </div>
  );
}

function Pill({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: ReactNode;
}) {
  return (
    <button
      type="button"
      aria-pressed={active}
      onClick={onClick}
      className={`press rounded-full border px-3 py-1.5 text-xs cursor-pointer ${
        active
          ? "bg-[color:var(--color-ink)] border-[color:var(--color-ink)] text-[color:var(--color-bg)]"
          : "border-[color:var(--color-line)] bg-[color:var(--color-bg)] hover:border-[color:var(--color-muted)]"
      }`}
    >
      {children}
    </button>
  );
}

function FilterGroup({
  label,
  options,
  value,
  onChange,
}: {
  label: string;
  options: readonly string[];
  value: number | null;
  onChange: (value: number | null) => void;
}) {
  return (
    <div role="group" aria-label={`Filter by ${label.toLowerCase()}`}>
      <div className="mb-2 text-[11px] uppercase tracking-[0.2em] text-[color:var(--color-muted)]">
        {label}
      </div>
      <div className="flex flex-wrap gap-1.5">
        <Pill active={value === null} onClick={() => onChange(null)}>
          All
        </Pill>
        {options.map((option, i) => (
          <Pill key={option} active={value === i} onClick={() => onChange(i)}>
            {option}
          </Pill>
        ))}
      </div>
    </div>
  );
}

function Metric({
  label,
  value,
  className = "",
}: {
  label: string;
  value: string;
  className?: string;
}) {
  return (
    <div
      className={`bg-[color:var(--color-bg)] p-5 flex flex-col-reverse justify-end gap-2 ${className}`}
    >
      <dt className="text-xs text-[color:var(--color-muted)]">{label}</dt>
      <dd className="display text-2xl md:text-3xl tabular-nums leading-none">
        {value}
      </dd>
    </div>
  );
}

function Panel({
  number,
  title,
  note,
  action,
  className = "",
  children,
}: {
  number: string;
  title: string;
  note: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section
      className={`min-w-0 rounded-2xl border border-[color:var(--color-line)] bg-[color:var(--color-surface)]/50 p-5 md:p-6 ${className}`}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 min-h-8">
        <h3 className="display text-lg">
          <span className="mono text-xs font-normal text-[color:var(--color-muted)] mr-2.5">
            {number}
          </span>
          {title}
        </h3>
        {action}
      </div>
      <p className="mt-1 mb-5 text-xs leading-relaxed text-[color:var(--color-muted)]">
        {note}
      </p>
      {children}
    </section>
  );
}

function BarRow({
  label,
  fill,
  value,
  detail,
  dimmed = false,
}: {
  label: string;
  /** Bar length from 0 to 1. */
  fill: number;
  value: string;
  detail: string;
  dimmed?: boolean;
}) {
  return (
    <span
      className={`flex flex-wrap sm:flex-nowrap items-center gap-x-3 gap-y-1.5 text-xs transition-opacity ${dimmed ? "opacity-35" : ""}`}
    >
      <span className="flex-1 sm:flex-none sm:w-24 truncate">{label}</span>
      {/* On phones the bar drops to its own full-width line. */}
      <span className="order-last basis-full sm:order-none sm:basis-0 sm:grow h-3 sm:h-5 rounded bg-[color:var(--color-bg)] overflow-hidden">
        <span
          className="block h-full rounded bg-[color:var(--color-accent)]/85 transition-[width] duration-500"
          style={{ width: `${fill * 100}%` }}
        />
      </span>
      <span className="mono w-14 shrink-0 text-right">{value}</span>
      <span className="mono w-16 shrink-0 text-right text-[color:var(--color-muted)]">
        {detail}
      </span>
    </span>
  );
}
