import { Link } from "react-router";
import logoMark from "../assets/logo-mark.png";

// The artwork is white on a dark background. The CSS classes in index.css hide that
// background with blend modes, so the PNG does not need any editing.
export function LogoMark({ size = 40, className = "" }) {
  return (
    <img
      src={logoMark}
      alt=""
      aria-hidden="true"
      className={`logo-on-dark shrink-0 object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  );
}

// onDark: use it on dark surfaces such as the sidebar
function Logo({ stacked = false, size = 44, onDark = false, className = "" }) {
  return (
    <Link
      to="/"
      aria-label="KhelMandal home"
      className={`inline-flex items-center ${
        stacked ? "flex-col gap-2" : "gap-2.5"
      } ${className}`}
    >
      <img
        src={logoMark}
        alt=""
        aria-hidden="true"
        className={`${onDark ? "logo-on-dark" : "logo-auto"} shrink-0 object-contain`}
        style={{ width: size, height: size }}
      />
      <span className="font-display text-xl font-semibold tracking-tight">
        KhelMandal
      </span>
    </Link>
  );
}

export default Logo;