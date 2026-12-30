/**
 * Aggregations behind the on-site dashboard. Each one mirrors a query in
 * /public/queries, re-run in the browser over whichever customers the
 * filters select.
 */

export const CHANNELS = [
  "Electronics",
  "Sports",
  "Home & Garden",
  "Groceries",
  "Clothing",
] as const;
export const GENDERS = ["Female", "Male", "Other"] as const;
export const AGE_GROUPS = ["18–24", "25–34", "35–44", "45–54", "55+"] as const;
export const INCOME_TIERS = [
  "Q1 · Low",
  "Q2 · Mid-low",
  "Q3 · Mid-high",
  "Q4 · High",
] as const;
export const RFM_TIERS = ["High", "Mid", "Low"] as const;
export const COHORT_YEARS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10] as const;

export type Customer = {
  channel: number;
  gender: number;
  age: number;
  score: number;
  years: number;
  frequency: number;
  amount: number;
  incomeTier: number;
  rfmTier: number;
};

/** `null` means "all". Values index into the label arrays above. */
export type Filters = {
  channel: number | null;
  gender: number | null;
  age: number | null;
};

export const NO_FILTERS: Filters = { channel: null, gender: null, age: null };

/** Row order matches the SELECT in scripts/build_dashboard_data.py. */
export function parseCustomers(rows: number[][]): Customer[] {
  return rows.map((r) => ({
    channel: r[0],
    gender: r[1],
    age: r[2],
    score: r[3],
    years: r[4],
    frequency: r[5],
    amount: r[6],
    incomeTier: r[7],
    rfmTier: r[8],
  }));
}

export function applyFilters(rows: Customer[], f: Filters): Customer[] {
  return rows.filter(
    (c) =>
      (f.channel === null || c.channel === f.channel) &&
      (f.gender === null || c.gender === f.gender) &&
      (f.age === null || c.age === f.age),
  );
}

export function ratio(part: number, whole: number): number {
  return whole === 0 ? 0 : part / whole;
}

export type Group = { customers: number; revenue: number; aov: number };

function groupBy(
  rows: Customer[],
  key: "channel" | "incomeTier",
  size: number,
): Group[] {
  const groups = Array.from({ length: size }, () => ({
    customers: 0,
    revenue: 0,
    aov: 0,
  }));
  for (const c of rows) {
    groups[c[key]].customers += 1;
    groups[c[key]].revenue += c.amount;
  }
  for (const g of groups) g.aov = ratio(g.revenue, g.customers);
  return groups;
}

/** Queries 1A and 4A. */
export const byChannel = (rows: Customer[]) =>
  groupBy(rows, "channel", CHANNELS.length);

/** Query 4B. Quartiles are fixed on the full customer base. */
export const byIncomeTier = (rows: Customer[]) =>
  groupBy(rows, "incomeTier", INCOME_TIERS.length);

/** Query 2A: each stage also requires every stage before it. */
export function funnel(rows: Customer[]) {
  const engaged = rows.filter((c) => c.score >= 40);
  const active = engaged.filter((c) => c.frequency >= 15);
  const highValue = active.filter((c) => c.amount >= 75);
  return [
    { label: "All users", rule: "Every customer", count: rows.length },
    { label: "Engaged", rule: "Spending score ≥ 40", count: engaged.length },
    { label: "Active buyers", rule: "15+ purchases", count: active.length },
    { label: "High-value", rule: "Last order ≥ $75", count: highValue.length },
  ];
}

/** Query 3B: retained means purchase_frequency >= 20. */
export function retention(rows: Customer[]) {
  return COHORT_YEARS.map((year) => {
    const cohort = rows.filter((c) => c.years === year);
    const retained = cohort.filter((c) => c.frequency >= 20).length;
    return {
      year,
      size: cohort.length,
      retained,
      rate: ratio(retained, cohort.length),
    };
  });
}

/** Query 5E: customers per channel in each RFM tier, as [channel][tier]. */
export function rfmByChannel(rows: Customer[]): number[][] {
  const grid = CHANNELS.map(() => RFM_TIERS.map(() => 0));
  for (const c of rows) grid[c.channel][c.rfmTier] += 1;
  return grid;
}

export function summary(rows: Customer[]) {
  const revenue = rows.reduce((sum, c) => sum + c.amount, 0);
  return {
    customers: rows.length,
    revenue,
    aov: ratio(revenue, rows.length),
    retained: ratio(rows.filter((c) => c.frequency >= 20).length, rows.length),
    highValue: ratio(rows.filter((c) => c.rfmTier === 0).length, rows.length),
  };
}
