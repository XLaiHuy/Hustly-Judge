export async function inspectGithub(raw: string) {
  const match = /^https:\/\/github\.com\/([\w-]+)\/([\w.-]+?)\/?$/i.exec(raw);
  if (!match || /^\.+$/.test(match[2])) return { status: "invalid_url" };
  const url =
    "https://api.github.com/repos/" +
    match[1] +
    "/" +
    match[2].replace(/\.git$/, "");
  const signal = AbortSignal.timeout(6000);
  async function read(path: string) {
    const r = await fetch(url + path, {
      signal,
      redirect: "error",
      headers: { Accept: "application/vnd.github+json" },
    });
    if (!r.ok) throw Error();
    return r.json();
  }
  try {
    if ((await read("")).private !== false) return { status: "not_public" };
    const [doc, tree] = await Promise.all([
      read("/readme").catch(() => null),
      read("/contents"),
    ]);
    return {
      status: "ok",
      readmeExcerpt: Buffer.from(doc?.content ?? "", "base64")
        .toString("utf8")
        .slice(0, 3000),
      topFiles: tree.slice(0, 100).map((item: { name: string }) => item.name),
    };
  } catch {
    return { status: "unavailable_or_private" };
  }
}
