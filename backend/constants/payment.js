// Payment rules in one place.

// How long an unpaid booking keeps its slot reserved
const HOLD_MINUTES = 10;

const PAYMENT_METHODS = ["esewa", "khalti", "bank", "cash"];

// Methods a player can use right now. Add "cash" / "bank" here when they are ready.
const ENABLED_METHODS = ["esewa", "khalti", "cash"];

// Methods that must be paid and verified online before the booking is confirmed
const ONLINE_METHODS = ["esewa", "khalti"];

const round2 = (n) => Math.round(n * 100) / 100;

// What the player sees before paying. No extra fees: rate x hours = total.
const buildBreakdown = (pricePerHour, durationMinutes) => {
  const hours = durationMinutes / 60;
  const subtotal = round2(pricePerHour * hours);
  return {
    ratePerHour: pricePerHour,
    durationMinutes,
    hours,
    subtotal,
    fees: 0,
    total: subtotal,
    currency: "NPR",
  };
};

module.exports = {
  HOLD_MINUTES,
  PAYMENT_METHODS,
  ENABLED_METHODS,
  ONLINE_METHODS,
  buildBreakdown,
};