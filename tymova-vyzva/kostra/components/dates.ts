import config from "@/vyzva.config";
import { challengeDates, dayOf, shiftDay } from "@/lib/scoring";
import type { Settings } from "@/lib/types";

const weekdays = ["neděle", "pondělí", "úterý", "středa", "čtvrtek", "pátek", "sobota"];
const time = new Intl.DateTimeFormat("cs-CZ", { timeZone: config.timezone, hour: "numeric", minute: "2-digit" });

/** Monday is 0: the column of the day in a week. */
export const weekColumn = (day: string) => (new Date(day + "T12:00:00Z").getUTCDay() + 6) % 7;
/** "24. 12." */
export const dayDigits = (day: string) => Number(day.slice(8)) + ". " + Number(day.slice(5, 7)) + ".";
/** "dnes", "včera", "pondělí 14. 12." */
export const dayTitle = (day: string, today: string) => day === today ? "dnes" : day === shiftDay(today, -1) ? "včera"
  : weekdays[new Date(day + "T12:00:00Z").getUTCDay()] + " " + dayDigits(day);
export const clockTime = (iso: string) => time.format(new Date(iso));
/** "17:20" today, "včera 17:20", "14. 12. 17:20" */
export function when(iso: string, today: string) {
  const day = dayOf(iso);
  return (day === today ? "" : day === shiftDay(today, -1) ? "včera " : dayDigits(day) + " ") + clockTime(iso);
}

/** The line beside the heading: { date: "čtvrtek 24. 12.", status: "12. den z 22" }. */
export function challengeDay(today: string, settings: Pick<Settings, "start_date" | "end_date">) {
  const days = challengeDates(settings), index = days.indexOf(today) + 1;
  return {
    date: weekdays[new Date(today + "T12:00:00Z").getUTCDay()] + " " + dayDigits(today),
    status: today < settings.start_date ? "začínáme " + dayDigits(settings.start_date) : today > settings.end_date ? "výzva skončila"
      : index === days.length ? "poslední den" : index + ". den z " + days.length,
  };
}
