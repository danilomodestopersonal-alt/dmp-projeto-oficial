export const KIDS_HOLIDAYS=new Set(["2026-09-07","2026-10-12","2026-11-02","2026-11-15","2026-11-22"]);

// The agreed break applies only to this transition. Never repeat it annually.
export const KIDS_LAST_REGULAR = "2026-12-19";
export const KIDS_FIRST_BREAK_DAY = "2026-12-20";
export const KIDS_LAST_BREAK_DAY = "2027-01-31";
export const KIDS_RETURN = "2027-02-01";
export const KIDS_GRID_THROUGH = "2027-06-30";
export function kidsInRecess(day:string) {
  return day >= KIDS_FIRST_BREAK_DAY && day < KIDS_RETURN;
}
