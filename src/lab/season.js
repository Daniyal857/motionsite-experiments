// Seasonal layer (hats, bunting, greetings, festive posters), shared by the lab kit and the gallery.
// On through HOLIDAY_LAST_DAY in the visitor's local time. ?holiday=1 / ?holiday=0 force it either way.
// Under ?freeze or ?t= it defaults to off, so test output never depends on the calendar.

/** Last day of the 2026 holiday layer (inclusive, local time). */
export const HOLIDAY_LAST_DAY = new Date(2027, 0, 2);

export function isHolidaySeason(now) {
  const end = new Date(HOLIDAY_LAST_DAY);
  end.setDate(end.getDate() + 1);
  return now < end;
}

export function holidayFlag(params, now = new Date()) {
  if (params.has('holiday')) return !['0', 'false', 'no', 'off'].includes(params.get('holiday').toLowerCase());
  if (params.has('freeze') || params.has('t')) return false;
  return isHolidaySeason(now);
}
