const millisecondsPerDay = 86_400_000;
const dateFormat = new Intl.DateTimeFormat('en-US', { dateStyle: 'medium', timeZone: 'UTC' });

export function dayOf(year: number, month: number, day: number): number {
  return Math.floor(Date.UTC(year, month - 1, day) / millisecondsPerDay);
}

export function parseDay(value: string): number {
  return Math.floor(Date.parse(value + 'T00:00:00Z') / millisecondsPerDay);
}

export function yearOf(day: number): number {
  return new Date(day * millisecondsPerDay).getUTCFullYear();
}

export function showDay(day: number): string {
  return dateFormat.format(day * millisecondsPerDay);
}

export function electionDay(year: number): number {
  const november = dayOf(year, 11, 1);
  const weekday = new Date(november * millisecondsPerDay).getUTCDay();
  return november + (8 - weekday) % 7 + 1;
}

export function electorsMeet(year: number): number {
  const first = dayOf(year, 12, 1);
  const weekday = new Date(first * millisecondsPerDay).getUTCDay();
  return first + (10 - weekday) % 7 + 13;
}

export function presentmentDeadline(day: number): number {
  let days = 0;
  while (days < 10) {
    day += 1;
    if (new Date(day * millisecondsPerDay).getUTCDay() !== 0) days += 1;
  }
  return day;
}

export function nextCampaignYear(day: number): number {
  let year = Math.ceil(yearOf(day) / 4) * 4;
  if (day > dayOf(year, 5, 1)) year += 4;
  return year;
}
