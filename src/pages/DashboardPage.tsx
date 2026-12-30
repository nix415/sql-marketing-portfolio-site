import type { CSSProperties } from "react";
import PageHeader from "../components/PageHeader";
import Dashboard from "../components/Dashboard";
import NextPageArrow from "../components/NextPageArrow";

export default function DashboardPage() {
  return (
    <>
      <PageHeader
        eyebrow="Visualization"
        title="Interactive dashboard."
        description="The same five analyses in one view. Filter by channel, gender, or age and every chart recalculates."
      />
      <div
        className="mx-auto max-w-6xl px-6 pb-24 hero-rise"
        style={{ "--hero-delay": "320ms" } as CSSProperties}
      >
        <Dashboard />
      </div>
      <NextPageArrow to="/methodology" label="Methodology" />
    </>
  );
}
