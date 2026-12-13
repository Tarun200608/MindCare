export function inPeriod(value, days, offset = 0) {
  if (days === "all") return !offset;
  const end = new Date();
  end.setHours(0,0,0,0);
  end.setDate(end.getDate() + 1 - offset * Number(days));
  const start = new Date(end);
  start.setDate(start.getDate() - Number(days));
  const time = new Date(value);
  return time >= start && time < end;
}
