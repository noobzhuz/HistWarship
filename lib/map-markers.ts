import type { MuseumMarks } from "./collections/states";

const yellow = "#FFBF00";
const blue = "#00BFFF";
const green = "#10B981";
const navy = "#0F172A";

// Both shapes end at the foot of the staff. The two half paths meet
// exactly at the midline, without per-instance SVG IDs or gradients.
const star = {
  anchorX: 22,
  staff: "M22 26V40",
  left: "M22 4L17 14L6 15.5L14 23L12 34L22 29",
  right: "L32 34L30 23L38 15.5L27 14Z",
};
const flag = {
  anchorX: 9,
  staff: "M9 4V40",
  left: "M23 7H9V26H23",
  right: "H37V7Z",
};

export function markerStyle({ favorite, want, visited }: MuseumMarks = {}) {
  if (!favorite && !want && !visited) return;
  const shape = favorite ? star : flag;
  const { anchorX, staff, left, right } = shape;
  const fill = visited ? green : want ? blue : yellow;
  const split = want && visited ? `<path d="${left}Z" fill="${blue}"/>` : "";
  const label = [favorite && "Favorite", want && "Want to visit", visited && "Visited"].filter(Boolean).join(", ");
  const svg = `<svg aria-hidden="true" viewBox="0 0 44 44" xmlns="http://www.w3.org/2000/svg">
    <path d="${staff}" stroke="${navy}" stroke-linecap="round" stroke-width="3"/>
    <circle cx="${anchorX}" cy="40" r="2.5" fill="${navy}"/>
    <path d="${left}${right}" fill="${fill}"/>${split}
    <path d="${left}${right}" fill="none" stroke="${navy}" stroke-linejoin="round" stroke-width="2"/>
  </svg>`;
  return { label, svg, anchorX, labelOffset: favorite ? 18 : 30 };
}
