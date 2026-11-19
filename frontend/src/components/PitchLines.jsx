function PitchLines({ className = "" }) {
  return (
    <svg
      aria-hidden="true"
      className={`pointer-events-none absolute inset-0 h-full w-full ${className}`}
      viewBox="0 0 800 400"
      preserveAspectRatio="xMidYMid slice"
      fill="none"
      stroke="currentColor"
      strokeWidth="4"
    >
      <rect x="40" y="40" width="720" height="320" rx="24" />
      <line x1="400" y1="40" x2="400" y2="360" />
      <circle cx="400" cy="200" r="64" />
      <rect x="40" y="130" width="90" height="140" />
      <rect x="670" y="130" width="90" height="140" />
    </svg>
  );
}

export default PitchLines;