import { Link } from "react-router";

const features = [
  {
    icon: "🔎",
    title: "Find your pitch",
    text: "Browse approved futsal venues and search by name or address.",
  },
  {
    icon: "🕒",
    title: "See free times",
    text: "Check which times are open on any day in the next two weeks.",
  },
  {
    icon: "🛡️",
    title: "No double-bookings",
    text: "Two people can never book the same time, even if they tap at once.",
  },
];

const steps = [
  { title: "Find a venue", text: "Search and pick the pitch you like." },
  { title: "Pick a time", text: "Choose any free start time and how long to play." },
  { title: "Show up and play", text: "Your booking is confirmed. Change of plans? Cancel it." },
];

// Faint futsal pitch markings behind the hero
function PitchLines() {
  return (
    <svg
      aria-hidden="true"
      className="pointer-events-none absolute inset-0 h-full w-full text-brand-500/15"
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

// A little example of what players see on a venue page
function SlotPreview() {
  const slots = [
    { time: "06:00 – 07:30", free: true },
    { time: "07:30 – 08:30", free: false },
    { time: "09:00 – 10:00", free: true },
    { time: "18:30 – 20:00", free: true },
  ];

  return (
    <div className="float mx-auto w-full max-w-sm rounded-3xl border-2 border-line bg-surface p-5 shadow-[0_8px_0_0_var(--color-brand-200)] dark:shadow-[0_8px_0_0_var(--color-brand-800)]">
      <div className="flex items-center justify-between">
        <div>
          <p className="font-display text-xl">Sample Arena</p>
          <p className="text-sm text-ink-soft">Saturday · pick a free time</p>
        </div>
        <span className="rounded-full bg-brand-100 px-3 py-1 text-xs font-extrabold text-brand-800 dark:bg-brand-900 dark:text-brand-200">
          OPEN
        </span>
      </div>

      <ul className="mt-4 grid gap-2">
        {slots.map((slot) => (
          <li
            key={slot.time}
            className={`flex items-center justify-between rounded-2xl border-2 px-4 py-3 font-bold ${
              slot.free
                ? "border-brand-300 bg-brand-50 text-brand-800 dark:border-brand-700 dark:bg-brand-900/40 dark:text-brand-100"
                : "border-line text-ink-soft line-through opacity-60"
            }`}
          >
            <span>{slot.time}</span>
            <span className="text-sm">{slot.free ? "Free" : "Booked"}</span>
          </li>
        ))}
      </ul>

      <p className="mt-3 text-center text-xs text-ink-soft">
        Example only. Real times come from each venue.
      </p>
    </div>
  );
}

function Home() {
  return (
    <>
      {/* Hero */}
      <section className="hero-bg relative overflow-hidden">
        <PitchLines />
        <div className="relative mx-auto grid max-w-6xl items-center gap-10 px-4 py-14 md:grid-cols-2 md:py-24">
          <div>
            <p className="inline-block -rotate-2 rounded-full bg-accent-500 px-4 py-1 text-sm font-extrabold text-white shadow-[0_3px_0_0_var(--color-accent-700)]">
              Futsal, sorted ⚡
            </p>
            <h1 className="mt-5 text-5xl sm:text-6xl lg:text-7xl">
              Book your next{" "}
              <span className="text-brand-600 dark:text-brand-300">match</span>{" "}
              in minutes.
            </h1>
            <p className="mt-5 max-w-lg text-lg text-ink-soft">
              Find futsal venues, see which times are free, and lock in your
              slot. No phone tag, no double-bookings.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link to="/venues" className="btn btn-primary text-lg">
                Find a venue
              </Link>
              <Link to="/signup" className="btn btn-ghost text-lg">
                List your venue
              </Link>
            </div>
          </div>

          <SlotPreview />
        </div>
      </section>

      {/* Why KhelMandal */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl sm:text-4xl">
          Everything you need to <span className="text-brand-600 dark:text-brand-300">play</span>
        </h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {features.map((feature) => (
            <article
              key={feature.title}
              className="card p-6 transition hover:-translate-y-1"
            >
              <div
                className="grid h-14 w-14 place-items-center rounded-2xl bg-brand-100 text-3xl dark:bg-brand-900"
                aria-hidden="true"
              >
                {feature.icon}
              </div>
              <h3 className="mt-4 text-2xl">{feature.title}</h3>
              <p className="mt-2 text-ink-soft">{feature.text}</p>
            </article>
          ))}
        </div>
      </section>

      {/* How it works */}
      <section className="border-y-2 border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-center text-3xl sm:text-4xl">How it works</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="text-center">
                <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-accent-500 font-display text-2xl text-white shadow-[0_4px_0_0_var(--color-accent-700)]">
                  {index + 1}
                </div>
                <h3 className="mt-4 text-2xl">{step.title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-ink-soft">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* For owners */}
      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="rounded-3xl bg-brand-700 px-6 py-12 text-center text-white dark:bg-brand-800 md:px-12">
          <h2 className="text-3xl sm:text-4xl">Own a futsal venue?</h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-100">
            List it, set your prices and opening hours, and let players book
            free times without the back-and-forth.
          </p>
          <Link to="/signup" className="btn btn-accent mt-8 text-lg">
            Get started
          </Link>
        </div>
      </section>
    </>
  );
}

export default Home;