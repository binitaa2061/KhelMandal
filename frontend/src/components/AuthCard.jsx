export default function AuthCard({ title, subtitle, children, footer }) {
  return (
    <div className="mx-auto w-full max-w-md px-4 py-10">
      <div className="card space-y-5 p-6 sm:p-8">
        <header className="space-y-1">
          <h1 className="text-2xl font-semibold text-(--ink)">{title}</h1>
          {subtitle && <p className="text-sm text-(--ink-soft)">{subtitle}</p>}
        </header>
        {children}
      </div>
      {footer && <p className="mt-5 text-center text-sm text-(--ink-soft)">{footer}</p>}
    </div>
  );
}

// error = red message, hint = neutral message (used for "username is available")
export function Field({ label, htmlFor, error, hint, children }) {
  return (
    <div className="space-y-1.5">
      <label htmlFor={htmlFor} className="text-sm font-medium text-(--ink)">{label}</label>
      {children}
      {error ? (
        <p className="text-sm text-red-600">{error}</p>
      ) : hint ? (
        <p className="text-sm text-(--ink-soft)">{hint}</p>
      ) : null}
    </div>
  );
}

export function FormError({ children }) {
  if (!children) return null;
  return <p role="alert" className="rounded-xl bg-red-500/10 px-4 py-3 text-sm text-red-600">{children}</p>;
}