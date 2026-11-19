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
  return <span className={`pill ${styles[status]}`}>{labels[status]}</span>;
}

export default StatusPill;