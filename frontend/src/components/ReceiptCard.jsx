import { receiptRows } from "../lib/receipt";

// The payment and booking details, as a small table
export default function ReceiptCard({ data }) {
  const rows = receiptRows(data);
  return (
    <dl className="divide-y divide-(--line) rounded-xl border border-(--line) text-sm" aria-label="Receipt">
      {rows.map(([label, value]) => (
        <div key={label} className="flex justify-between gap-4 px-4 py-2.5">
          <dt className="text-(--ink-soft)">{label}</dt>
          <dd className="break-all text-right font-medium text-(--ink)">{value}</dd>
        </div>
      ))}
    </dl>
  );
}