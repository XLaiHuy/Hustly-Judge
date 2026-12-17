import type { Item } from "@/lib/db";
export function date(d: Date, prefs?: { date?: string; timezone?: string }) {
  return new Date(d).toLocaleDateString(
    prefs?.date === "MM/DD/YYYY" ? "en-US" : "en-GB",
    {
      day: "2-digit",
      month: "2-digit",
      year: "numeric",
      timeZone: prefs?.timezone || "Asia/Ho_Chi_Minh",
    },
  );
}
export const days = (item: Item) =>
  Math.ceil((+new Date(item.deadline) - Date.now()) / 86400000);
export function Poster({ item }: { item: Item }) {
  const banner = (item.info as any).banner;
  if (banner)
    return (
      <img className="poster aspect-square object-cover" src={banner} alt="" />
    );
  const n = Number(item.id.split("-")[1]) || 1;
  return (
    <div aria-hidden className={"poster p" + n}>
      <svg
        viewBox="0 0 120 120"
        fill="none"
        stroke="currentColor"
        strokeWidth=".9"
      >
        {Array.from({ length: 19 }, (_, i) =>
          n % 3 === 1 ? (
            <ellipse
              key={i}
              cx="64"
              cy="53"
              rx="55"
              ry="23"
              transform={"rotate(" + i * 9 + " 65 57)"}
            />
          ) : n % 3 === 2 ? (
            <path
              key={i}
              d={
                "M-10 " +
                (48 + i * 4) +
                " Q 54 " +
                (131 - i * 4) +
                " 72 " +
                (55 + i * 2) +
                " T 130 " +
                (32 + i * 3)
              }
            />
          ) : (
            <rect
              key={i}
              x={10 + i * 2}
              y={10 + i * 2}
              width={100 - i * 4}
              height={100 - i * 4}
              rx={8}
              transform={"rotate(" + i * 5 + " 60 60)"}
            />
          ),
        )}
      </svg>
      <strong>
        {!item.id.startsWith("demo-")
          ? item.title
              .split(/\s+/)
              .slice(0, 4)
              .map((w) => w[0])
              .join("")
              .toUpperCase()
          : ["", "ORBIT", "GREEN\nSHIFT", "LAUNCH", "OCEAN", "PIXEL", "CITIES"][
              n
            ] || "SPACE"}
      </strong>
      <small>HUSTLY / {new Date(item.deadline).getUTCFullYear()}</small>
    </div>
  );
}
