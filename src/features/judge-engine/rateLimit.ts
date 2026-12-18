const shared = globalThis as typeof globalThis & {
  judgeWindows?: Map<string, number[]>;
};
const windows = (shared.judgeWindows ??= new Map<string, number[]>());
const duration = 60_000;
export function throttle(
  actorKey: string,
  kind: "probe" | "extract",
  now = Date.now(),
) {
  const key = kind + ":" + actorKey;
  for (const [id, times] of windows)
    if (times[times.length - 1] <= now - duration) windows.delete(id);
  const times = (windows.get(key) ?? []).filter((t) => t > now - duration);
  if (times.length >= (kind === "probe" ? 6 : 20)) {
    const retry = Math.ceil((times[0] + duration - now) / 1000);
    throw Response.json(
      {
        error:
          "Quá nhiều yêu cầu. Thử lại sau. / Too many requests. Try again later.",
      },
      { status: 429, headers: { "Retry-After": String(retry) } },
    );
  }
  times.push(now);
  windows.set(key, times);
}
