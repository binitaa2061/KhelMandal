import Topbar from "../components/Topbar";

function DashboardPlaceholder({ icon: Icon, title, text }) {
  return (
    <>
      <Topbar title={title} />
      <div className="card mx-auto mt-6 max-w-xl p-10 text-center">
        <div className="mx-auto grid h-14 w-14 place-items-center rounded-full bg-brand-100 text-brand-700 dark:bg-brand-900 dark:text-brand-200">
          <Icon size={26} aria-hidden="true" />
        </div>
        <p className="mt-4 text-ink-soft">{text}</p>
      </div>
    </>
  );
}

export default DashboardPlaceholder;