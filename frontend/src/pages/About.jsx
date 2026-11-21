import { Link } from "react-router";
import { Search, CalendarCheck, ShieldCheck } from "lucide-react";

const points = [
  { icon: Search, title: "Find", text: "Search turfs by name or area, or see the ones near you." },
  { icon: CalendarCheck, title: "Book", text: "See free times and book 1 hour or more, up to 14 days ahead." },
  { icon: ShieldCheck, title: "No double bookings", text: "Two people can never hold the same time on the same turf." },
];

export default function About() {
  return (
    <div className="mx-auto max-w-4xl space-y-10 px-4 py-12">
      <header className="space-y-3">
        <h1 className="text-3xl font-semibold text-(--ink)">About KhelMandal</h1>
        <p className="max-w-2xl text-(--ink-soft)">
          KhelMandal makes booking a futsal turf simple. Players see real availability instead of
          calling around, and turf owners manage their venue, prices and bookings in one place.
        </p>
      </header>
      <div className="grid gap-5 sm:grid-cols-3">
        {points.map(({ icon: Icon, title, text }) => (
          <div key={title} className="card space-y-2 p-5">
            <Icon size={22} className="text-(--ink)" />
            <h3 className="font-semibold text-(--ink)">{title}</h3>
            <p className="text-sm text-(--ink-soft)">{text}</p>
          </div>
        ))}
      </div>
      <section className="card space-y-2 p-6">
        <h2 className="text-lg font-semibold text-(--ink)">For turf owners</h2>
        <p className="text-sm text-(--ink-soft)">
          List your turf, set opening hours and prices, and track every booking and payment.
        </p>
        <Link to="/venues" className="btn btn-primary inline-flex">Browse turfs</Link>
      </section>
    </div>
  );
}