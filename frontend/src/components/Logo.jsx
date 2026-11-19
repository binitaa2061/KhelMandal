import { Link } from "react-router";
import logoMark from "../assets/logo-mark.png";

// The PNG is used as a mask, so the logo takes the colour of the surrounding text:
// white in the sidebar, dark green on light pages. The PNG needs a transparent background.
export function LogoMark({ size = 40, className = "" }) {
  const mask = `url(${logoMark}) center / contain no-repeat`;

  return (
    <span
      aria-hidden="true"
      className={`inline-block shrink-0 ${className}`}
      style={{
        width: size,
        height: size,
        backgroundColor: "currentColor",
        WebkitMask: mask,
        mask,
      }}
    />
  );
}

function Logo({ stacked = false, size = 44, className = "" }) {
  return (
    <Link
      to="/"
      aria-label="KhelMandal home"
      className={`inline-flex items-center ${
        stacked ? "flex-col gap-2" : "gap-2.5"
      } ${className}`}
    >
      <LogoMark size={size} />
      <span className="font-display text-xl font-semibold tracking-tight">
        KhelMandal
      </span>
    </Link>
  );
}

export default Logo;