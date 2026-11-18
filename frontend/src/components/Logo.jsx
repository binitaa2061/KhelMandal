import { Link } from "react-router";

function Logo() {
  return (
    <Link
      to="/"
      className="inline-flex items-center gap-2"
      aria-label="KhelMandal home"
    >
      <span
        className="grid h-9 w-9 place-items-center rounded-full bg-brand-500 text-lg shadow-[0_3px_0_0_var(--color-brand-700)]"
        aria-hidden="true"
      >
        ⚽
      </span>
      <span className="font-display text-2xl text-brand-700 dark:text-brand-300">
        KhelMandal
      </span>
    </Link>
  );
}

export default Logo;