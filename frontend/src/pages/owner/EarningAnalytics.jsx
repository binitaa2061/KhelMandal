import { useState } from "react";
import { ArrowUp, TrendingUp } from "lucide-react";
import Topbar from "../../components/Topbar";
import { DonutChart, LineAreaChart } from "../../components/charts";
import { formatRs } from "../../lib/format";

// Sample data. The real numbers will come from the API later.
const periods = {
  "7D": {
    total: 13900,
    change: 8,
    data: [
      { label: "Mon", value: 1200 },
      { label: "Tue", value: 1500 },
      { label: "Wed", value: 900 },
      { label: "Thu", value: 2100 },
      { label: "Fri", value: 2400 },
      { label: "Sat", value: 3000 },
      { label: "Sun", value: 2800 },
    ],
  },
  "1M": {
    total: 48500,
    change: 12,
    data: [
      { label: "Week 1", value: 12000 },
      { label: "Week 2", value: 17500 },
      { label: "Week 3", value: 28000 },
      { label: "Week 4", value: 25000 },
    ],
  },
  "3M": {
    total: 131000,
    change: 9,
    data: [
      { label: "Sep", value: 38000 },
      { label: "Oct", value: 44500 },
      { label: "Nov", value: 48500 },
    ],
  },
  "6M": {
    total: 247000,
    change: 15,
    data: [
      { label: "Jun", value: 31000 },
      { label: "Jul", value: 36500 },
      { label: "Aug", value: 40000 },
      { label: "Sep", value: 38000 },
      { label: "Oct", value: 44500 },
      { label: "Nov", value: 48500 },
    ],
  },
  "1Y": {
    total: 468000,
    change: 21,
    data: [
      { label: "Dec", value: 22000 },
      { label: "Jan", value: 25000 },
      { label: "Feb", value: 27500 },
      { label: "Mar", value: 30000 },
      { label: "Apr", value: 33500 },
      { label: "May", value: 36000 },
      { label: "Jun", value: 31000 },
      { label: "Jul", value: 36500 },
      { label: "Aug", value: 40000 },
      { label: "Sep", value: 38000 },
      { label: "Oct", value: 44500 },
      { label: "Nov", value: 48500 },
    ],
  },
};

const venueSlices = [
  { label: "Futsal Arena", value: 60, color: "var(--color-volt-500)" },
  { label: "PlayZone Futsal", value: 40, color: "var(--color-brand-700)" },
];

const transactions = [
  { title: "Booking Payment", when: "Nov 20, 2025 • 7:00 PM", amount: 1500 },
  { title: "Booking Payment", when: "Nov 18, 2025 • 6:00 PM", amount: 1500 },
];

function EarningAnalytics() {
  const [period, setPeriod] = useState("1M");
  const current = periods[period];

  return (
    <>
      <Topbar title="Earning Analytics" />

      <div className="space-y-6 pb-10">
        <div
          role="group"
          aria-label="Time period"
          className="flex flex-wrap gap-2"
        >
          {Object.keys(periods).map((key) => (
            <button
              key={key}
              type="button"
              onClick={() => setPeriod(key)}
              aria-pressed={period === key}
              className={`rounded-lg px-4 py-1.5 text-sm font-semibold transition ${
                period === key
                  ? "bg-brand-700 text-white"
                  : "bg-brand-100 text-ink hover:bg-brand-200 dark:bg-brand-900 dark:hover:bg-brand-800"
              }`}
            >
              {key}
            </button>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-5">
          <div className="space-y-6 lg:col-span-2">
            <section className="card p-5">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-ink-soft">Total Earnings</p>
                  <p className="mt-2 text-3xl font-semibold">{formatRs(current.total)}</p>
                  <p className="mt-2 flex items-center gap-1 text-sm font-semibold text-brand-600 dark:text-brand-300">
                    <ArrowUp size={14} aria-hidden="true" /> {current.change}%
                  </p>
                </div>
                <TrendingUp
                  size={26}
                  aria-hidden="true"
                  className="text-brand-600 dark:text-brand-300"
                />
              </div>
            </section>

            <section className="card p-5">
              <h2 className="text-lg">Earnings by Venue</h2>
              <div className="mt-4 flex flex-wrap items-center gap-6">
                <DonutChart slices={venueSlices} />
                <ul className="space-y-3 text-sm">
                  {venueSlices.map((slice) => (
                    <li key={slice.label} className="flex items-center gap-3">
                      <span
                        className="h-2.5 w-2.5 rounded-full"
                        style={{ backgroundColor: slice.color }}
                        aria-hidden="true"
                      />
                      <span>{slice.label}</span>
                      <span className="ml-auto pl-4 font-semibold">{slice.value}%</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </div>

          <div className="space-y-6 lg:col-span-3">
            <section className="card p-5">
              <LineAreaChart data={current.data} formatValue={formatRs} />
            </section>

            <section className="card p-5">
              <h2 className="text-lg">Recent Transactions</h2>
              <ul className="mt-4 divide-y divide-line">
                {transactions.map((item) => (
                  <li key={item.when} className="flex items-center gap-3 py-3">
                    <span
                      className="h-2.5 w-2.5 rounded-full bg-brand-500"
                      aria-hidden="true"
                    />
                    <div className="flex-1">
                      <p className="text-sm font-medium">{item.title}</p>
                      <p className="text-xs text-ink-soft">{item.when}</p>
                    </div>
                    <p className="font-semibold text-brand-600 dark:text-brand-300">
                      + {formatRs(item.amount)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>
          </div>
        </div>

        <p className="text-center text-xs text-ink-soft">
          Sample data for the design preview.
        </p>
      </div>
    </>
  );
}

export default EarningAnalytics;