import { Link } from "react-router";

function ComingSoon({ emoji, title, text }) {
  return (
    <section className="mx-auto max-w-2xl px-4 py-20 text-center">
      <div
        className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-brand-100 text-4xl dark:bg-brand-900"
        aria-hidden="true"
      >
        {emoji}
      </div>
      <h1 className="mt-6 text-4xl">{title}</h1>
      <p className="mt-3 text-ink-soft">{text}</p>
      <Link to="/" className="btn btn-primary mt-8">
        Back to home
      </Link>
    </section>
  );
}

export default ComingSoon;