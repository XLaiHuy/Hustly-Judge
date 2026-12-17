export const projectTypes = [
  "Product",
  "Volunteer",
  "Research",
  "Creative",
  "Others",
];
export const durations = ["1-2 weeks", "1-3 months", "3-6 months", "6+ months"];
export function vacancies(p: any) {
  return p.status === "Active" && p.info.recruiting === "Open now"
    ? p.roles.reduce(
        (n: number, r: any) => n + r.needed - r._count.applications,
        0,
      )
    : 0;
}
