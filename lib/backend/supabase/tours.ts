import type { Tour } from "../../quick-check/validate-input";

/** The columns that hold one or two tours, as the database returns them. */
export interface TourColumns {
  tour_start: string;
  tour_end: string;
  second_tour_start: string | null;
  second_tour_end: string | null;
}

export function toTours(row: TourColumns): Tour[] {
  const tours = [toTour(row.tour_start, row.tour_end)];
  if (row.second_tour_start !== null && row.second_tour_end !== null) {
    tours.push(toTour(row.second_tour_start, row.second_tour_end));
  }
  return tours;
}

/** The database returns `06:00:00`, the calculation accepts only `06:00`. */
function toTour(start: string, end: string): Tour {
  return { start: start.slice(0, 5), end: end.slice(0, 5) };
}
