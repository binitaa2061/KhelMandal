// Cancellation reasons offered to each role.
// "code" is stored in the database, "label" is what the frontend shows.
const CANCELLATION_REASONS = {
  player: [
    { code: "change_of_plans", label: "Change of plans" },
    { code: "team_unavailable", label: "Team members are not available" },
    { code: "booked_by_mistake", label: "Booked by mistake" },
    { code: "found_another_venue", label: "Found another venue" },
    { code: "weather", label: "Bad weather" },
    { code: "other", label: "Other (please explain)" },
  ],
  owner: [
    { code: "maintenance", label: "Maintenance or repairs" },
    { code: "venue_unavailable", label: "Venue unavailable (private event or emergency)" },
    { code: "player_request", label: "Requested by the player" },
    { code: "weather", label: "Bad weather" },
    { code: "other", label: "Other (please explain)" },
  ],
  admin: [
    { code: "policy_violation", label: "Policy violation" },
    { code: "venue_suspended", label: "Venue suspended or removed" },
    { code: "other", label: "Other (please explain)" },
  ],
};

// Every code that can be stored (each appears once)
const ALL_REASON_CODES = [
  ...new Set(
    Object.values(CANCELLATION_REASONS)
      .flat()
      .map((reason) => reason.code)
  ),
];

module.exports = { CANCELLATION_REASONS, ALL_REASON_CODES };