import { lookup } from "node:dns/promises";
import { BlockList, connect, type Socket } from "node:net";
import { createServer, request } from "node:http";
import { once } from "node:events";

const denied = new BlockList();
for (const range of [
  "0.0.0.0/8",
  "10.0.0.0/8",
  "100.64.0.0/10",
  "127.0.0.0/8",
  "169.254.0.0/16",
  "172.16.0.0/12",
  "192.0.0.0/24",
  "192.0.2.0/24",
  "192.88.99.0/24",
  "192.168.0.0/16",
  "198.18.0.0/15",
  "198.51.100.0/24",
  "203.0.113.0/24",
  "224.0.0.0/3",
  "168.63.129.16/32",
]) {
  const [ip, bits] = range.split("/");
  denied.addSubnet(ip, Number(bits));
}
const globalV6 = new BlockList();
globalV6.addSubnet("2000::", 3, "ipv6");
denied.addSubnet("2001::", 23, "ipv6");
denied.addSubnet("2001:db8::", 32, "ipv6");
denied.addSubnet("2002::", 16, "ipv6");
denied.addSubnet("3fff::", 20, "ipv6");

export class Blocked extends Error {}
export async function target(raw: string) {
  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw new Blocked();
  }
  const host = url.hostname.replace(/^\[|\]$/g, "").replace(/\.$/, "");
  if (
    !["http:", "https:"].includes(url.protocol) ||
    url.username ||
    url.password ||
    !host ||
    host.includes("%") ||
    /(^|\.)(localhost|internal|local)$/i.test(host)
  )
    throw new Blocked();
  const records = await lookup(host, { all: true, verbatim: false });
  if (
    !records.length ||
    records.some(({ address, family }) =>
      family === 4
        ? denied.check(address)
        : !globalV6.check(address, "ipv6") || denied.check(address, "ipv6"),
    )
  )
    throw new Blocked();
  return {
    url,
    address: records[0].address,
    port: Number(url.port) || (url.protocol === "https:" ? 443 : 80),
  };
}

// Chromium sends every hop (including redirects, CONNECT and subresources)
// through this ephemeral loopback proxy. Dial only the exact validated IP.
export async function guardedProxy(signal: AbortSignal) {
  const sockets = new Set<Socket>();
  function track(socket: Socket) {
    sockets.add(socket);
    socket.once("close", () => sockets.delete(socket));
    return socket;
  }
  let blocked = false;
  async function resolve(raw: string) {
    try {
      const result = await target(raw);
      signal.throwIfAborted();
      return result;
    } catch (error) {
      if (error instanceof Blocked) blocked = true;
      throw error;
    }
  }
  const server = createServer(async (req, res) => {
    try {
      const { address, port, url } = await resolve(req.url ?? "");
      if (
        url.protocol !== "http:" ||
        !["GET", "HEAD"].includes(req.method ?? "")
      )
        throw new Blocked();
      const out = request(
        {
          hostname: address,
          port,
          method: req.method,
          path: url.pathname + url.search,
          headers: {
            host: url.host,
            accept: req.headers.accept ?? "*/*",
            "user-agent": req.headers["user-agent"] ?? "Chromium",
          },
          agent: false,
          signal,
        },
        (up) => {
          res.writeHead(up.statusCode ?? 502, up.headers);
          up.on("error", () => res.destroy()).pipe(res);
        },
      );
      out.on("error", () => res.destroy());
      out.end();
    } catch {
      res.destroy();
    }
  });
  server.on("connection", track);
  server.on("connect", async (req, client, head) => {
    client.on("error", () => client.destroy());
    try {
      const { address, port } = await resolve("https://" + req.url);
      const upstream = track(
        connect({ host: address, port }, () => {
          client.write("HTTP/1.1 200 Connection Established\r\n\r\n");
          if (head.length) upstream.write(head);
          upstream.pipe(client).pipe(upstream);
        }),
      );
      upstream.on("error", () => client.destroy());
      client.once("close", () => upstream.destroy());
    } catch {
      client.destroy();
    }
  });
  server.listen(0, "127.0.0.1");
  await once(server, "listening");
  function close() {
    server.close();
    for (const socket of sockets) socket.destroy();
  }
  if (signal.aborted) {
    close();
    signal.throwIfAborted();
  }
  signal.addEventListener("abort", close, { once: true });
  const address = server.address();
  if (!address || typeof address === "string") throw Error();
  return { server: "http://127.0.0.1:" + address.port, blocked: () => blocked };
}
