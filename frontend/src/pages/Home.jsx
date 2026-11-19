import { Link } from "react-router";
import { ArrowRight, CalendarDays, Search, ShieldCheck } from "lucide-react";
import PitchLines from "../components/PitchLines";
import { LogoMark } from "../components/Logo";

const features = [
  {
    icon: Search,
    title: "Find your turf",
    text: "Browse futsal venues and search by name or address.",
  },
  {
    icon: CalendarDays,
    title: "See free times",
    text: "Check which times are open on any day in the next two weeks.",
  },
  {
    icon: ShieldCheck,
    title: "No double-bookings",
    text: "Two people can never book the same time.",
  },
];

const steps = [
  { title: "Find a turf", text: "Search and pick the venue you like." },
  { title: "Pick a time", text: "Choose any free start time and how long to play." },
  { title: "Show up and play", text: "Your booking is confirmed. Plans change? Cancel it." },
];

function Home() {
  return (
    <>
      <section className="mx-auto max-w-6xl px-4 pt-8 sm:pt-12">
        <div className="relative overflow-hidden rounded-3xl bg-brand-800 px-6 py-14 text-white sm:px-12 sm:py-20">
          <PitchLines className="text-white/10" />
          <LogoMark
            size={340}
            className="pointer-events-none absolute -right-8 top-1/2 hidden -translate-y-1/2 text-white opacity-10 md:block"
          />

          <div className="relative max-w-xl">
            <p className="text-sm font-semibold uppercase tracking-widest text-volt-400">
              Futsal booking made simple
            </p>
            <h1 className="mt-4 text-4xl sm:text-6xl">Book Your Next Game</h1>
            <p className="mt-4 text-lg text-brand-100">
              Play • Connect • Enjoy. Find futsal turfs, see which times are
              free, and lock in your slot.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link to="/venues" className="btn btn-volt">
                Explore Turfs <ArrowRight size={18} aria-hidden="true" />
              </Link>
              <Link
                to="/signup"
                className="btn btn-outline border-white/40 text-white hover:bg-white/10"
              >
                List your turf
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <h2 className="text-center text-3xl">Everything you need to play</h2>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {features.map(({ icon: Icon, title, text }) => (
            <article key={title} className="card p-6">
              <div className="grid h-12 w-12 place-items-center rounded-xl bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-200">
                <Icon size={24} aria-hidden="true" />
              </div>
              <h3 className="mt-4 text-xl">{title}</h3>
              <p className="mt-2 text-ink-soft">{text}</p>
            </article>
          ))}
        </div>
      </section>

      <section className="border-y border-line bg-surface">
        <div className="mx-auto max-w-6xl px-4 py-16">
          <h2 className="text-center text-3xl">How it works</h2>
          <ol className="mt-10 grid gap-8 md:grid-cols-3">
            {steps.map((step, index) => (
              <li key={step.title} className="text-center">
                <div className="mx-auto grid h-12 w-12 place-items-center rounded-full bg-brand-600 font-display text-xl font-semibold text-white">
                  {index + 1}
                </div>
                <h3 className="mt-4 text-xl">{step.title}</h3>
                <p className="mx-auto mt-2 max-w-xs text-ink-soft">{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-6xl px-4 py-16">
        <div className="rounded-3xl bg-brand-800 px-6 py-12 text-center text-white md:px-12">
          <h2 className="text-3xl">Own a futsal turf?</h2>
          <p className="mx-auto mt-3 max-w-xl text-brand-100">
            List it, set your prices and opening hours, and let players book
            free times without the back-and-forth.
          </p>
          <Link to="/signup" className="btn btn-volt mt-8">
            Get started <ArrowRight size={18} aria-hidden="true" />
          </Link>
        </div>
      </section>
    </>
  );
}

export default Home;