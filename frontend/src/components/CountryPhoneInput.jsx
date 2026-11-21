import { useEffect, useMemo, useRef, useState } from "react";
import { ChevronDown } from "lucide-react";
import { getCountries, getCountryCallingCode } from "libphonenumber-js";
import "flag-icons/css/flag-icons.min.css";

const names = new Intl.DisplayNames(["en"], { type: "region" });

export const ALL_COUNTRIES = getCountries()
  .map((code) => ({ code, name: names.of(code) || code, dial: getCountryCallingCode(code) }))
  .sort((a, b) => a.name.localeCompare(b.name));

function Flag({ code }) {
  return <span className={`fi fi-${code.toLowerCase()} shrink-0 rounded-[2px]`} aria-hidden="true" />;
}

// Country picker (flag + dial code) next to a number box. Parent keeps { country, national }.
export default function CountryPhoneInput({ country, national, onChange, id = "phone" }) {
  const [open, setOpen] = useState(false);
  const [query, setQuery] = useState("");
  const boxRef = useRef(null);

  useEffect(() => {
    if (!open) return;
    const close = (e) => { if (!boxRef.current?.contains(e.target)) setOpen(false); };
    document.addEventListener("mousedown", close);
    return () => document.removeEventListener("mousedown", close);
  }, [open]);

  const current = ALL_COUNTRIES.find((c) => c.code === country);
  const list = useMemo(() => {
    const q = query.trim().toLowerCase().replace(/^\+/, "");
    if (!q) return ALL_COUNTRIES;
    return ALL_COUNTRIES.filter(
      (c) => c.name.toLowerCase().includes(q) || c.dial.startsWith(q) || c.code.toLowerCase() === q
    );
  }, [query]);

  return (
    <div className="relative flex gap-2" ref={boxRef}>
      <button
        type="button"
        onClick={() => setOpen(!open)}
        className="field flex !w-auto shrink-0 items-center gap-2"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label="Choose country code"
      >
        <Flag code={country} />
        <span>+{current?.dial}</span>
        <ChevronDown size={14} />
      </button>
      <input
        id={id}
        className="field"
        type="tel"
        inputMode="tel"
        autoComplete="tel-national"
        placeholder="Phone number (optional)"
        value={national}
        onChange={(e) => onChange({ country, national: e.target.value })}
      />

      {open && (
        <div className="absolute left-0 top-full z-20 mt-2 w-72 max-w-full rounded-xl border border-(--line) bg-(--surface) p-2 shadow-lg">
          <input
            autoFocus
            className="field mb-2"
            placeholder="Search country or code"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
          />
          <ul role="listbox" className="max-h-60 overflow-y-auto overscroll-contain">
            {list.map((c) => (
              <li key={c.code}>
                <button
                  type="button"
                  role="option"
                  aria-selected={c.code === country}
                  onClick={() => { onChange({ country: c.code, national }); setOpen(false); setQuery(""); }}
                  className="flex w-full items-center gap-3 rounded-lg px-2 py-2 text-left text-sm text-(--ink) hover:bg-(--line)"
                >
                  <Flag code={c.code} />
                  <span className="flex-1 truncate">{c.name}</span>
                  <span className="text-(--ink-soft)">+{c.dial}</span>
                </button>
              </li>
            ))}
            {list.length === 0 && <li className="px-2 py-3 text-sm text-(--ink-soft)">No match</li>}
          </ul>
        </div>
      )}
    </div>
  );
}