// The local ports (docs/local-ports.md): ports.json, wrangler.toml and the docs
// agree, and no other fixed local port is configured. Runs in Node, not in
// workerd, because it reads the repository's files (vitest.config.ts).
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

const root = new URL("../", import.meta.url);
const read = (path) => readFileSync(new URL(path, root), "utf8").replaceAll("\r\n", "\n");

// Block n owns the ports 20000 + 100n to 20099 + 100n; a service has the same
// position in every block.
const port = (block, position) => 20000 + 100 * block + position;
const WORKER_BLOCK = 8;
const worker = { app: port(WORKER_BLOCK, 0), inspector: port(WORKER_BLOCK, 21) };
// The local sites: as Pages serves them, astro dev, astro preview.
const sites = { "astragroup-website-fasadanakljuc": 16, "astragroup-website-strehanakljuc": 17 };
const siteOrigins = Object.fromEntries(
  Object.entries(sites).map(([site, block]) => [site, [0, 6, 8].map((position) => `http://localhost:${port(block, position)}`)]),
);

const toml = read("wrangler.toml");
/** The lines of one table of wrangler.toml, up to the next table. */
const table = (name) => toml.split(`\n[${name}]\n`)[1]?.split(/\n\[/)[0] ?? "";

describe("local ports", () => {
  it("ports.json holds the block and its ports", () => {
    expect(JSON.parse(read("ports.json"))).toEqual({ block: WORKER_BLOCK, ports: worker });
  });

  it("wrangler dev listens on them, on 127.0.0.1", () => {
    const dev = table("dev");
    expect(dev).toMatch(new RegExp(`^port = ${worker.app}$`, "m"));
    expect(dev).toMatch(new RegExp(`^inspector_port = ${worker.inspector}$`, "m"));
    expect(dev).toMatch(/^ip = "127\.0\.0\.1"$/m);
  });

  it("the local SITES allow each site's own ports, and no others", () => {
    const vars = /^SITES = '''\n([\s\S]*?)\n'''$/m.exec(table("vars"));
    expect(JSON.parse(vars?.[1] ?? "null")).toEqual(siteOrigins);
  });

  it("docs/local-ports.md names every port", () => {
    const docs = read("docs/local-ports.md");
    for (const number of Object.values(worker)) expect(docs).toContain(`\`${number}\``);
    for (const origin of Object.values(siteOrigins).flat()) expect(docs).toContain(`<${origin}>`);
  });

  it("no other fixed local port is configured", () => {
    const allowed = new Set([...Object.values(worker), ...Object.values(siteOrigins).flat().map((o) => Number(new URL(o).port))]);
    const patterns = [
      /(?:localhost|127\.0\.0\.1|0\.0\.0\.0|\[::1?\]):(\d+)/g,
      /--(?:inspector-)?port[ =]+(\d+)/g,
      /^\s*(?:inspector_)?port\s*=\s*(\d+)/gm,
    ];
    // Tracked and new files. The tests hold sample origins, which open nothing.
    const files = execFileSync("git", ["ls-files", "--cached", "--others", "--exclude-standard"], { cwd: fileURLToPath(root), encoding: "utf8" })
      .split("\n")
      .filter((path) => path && !path.startsWith("test/") && path !== "pnpm-lock.yaml" && existsSync(new URL(path, root)));
    const others = files.flatMap((path) => {
      const text = read(path);
      return patterns.flatMap((pattern) =>
        [...text.matchAll(pattern)].filter((match) => !allowed.has(Number(match[1]))).map((match) => `${path}: ${match[0].trim()}`),
      );
    });
    expect(others).toEqual([]);
  });
});
