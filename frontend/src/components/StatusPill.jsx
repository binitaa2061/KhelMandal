const styles = {
  confirmed: "pill-confirmed",
  pending: "pill-pending",
  cancelled: "pill-cancelled",
  completed: "pill-completed",
};

const labels = {
  confirmed: "Confirmed",
  pending: "Pending",
  cancelled: "Cancelled",
  completed: "Completed",
};

function StatusPill({ status }) {
  return (
    <span className={`pill ${styles[status]}`}>
      <span
        className="mr-1.5 h-1.5 w-1.5 rounded-full bg-current"
        aria-hidden="true"
      />
      {labels[status]}
    </span>
  );
}

export default StatusPill;