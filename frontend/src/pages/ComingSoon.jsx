import { Link } from "react-router";

function ComingSoon({ icon: Icon, title, text }) {
  return (
    <section className="mx-auto max-w-2xl px-4 py-16 text-center">
      <div className="mx-auto grid h-16 w-16 place-items-center rounded-full bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-200">
        <Icon size={28} aria-hidden="true" />
      </div>
      <h1 className="mt-6 text-3xl">{title}</h1>
      <p className="mt-3 text-ink-soft">{text}</p>
      <Link to="/" className="btn btn-primary mt-8">
        Back to home
      </Link>
    </section>
  );
}

export default ComingSoon;