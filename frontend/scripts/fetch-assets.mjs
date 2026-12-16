// Prepares public/v86/ for the web terminal.
// Runs automatically before `npm run dev` and `npm run build`.
//  - downloads the BIOS files (skipped when already present)
//  - checks that the Alpine image has been built
import { existsSync } from "node:fs";
import { mkdir, stat, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { alpineFiles, v86Dir } from "./paths.mjs";

const bios = [
  ["seabios.bin", "https://raw.githubusercontent.com/copy/v86/master/bios/seabios.bin"],
  ["vgabios.bin", "https://raw.githubusercontent.com/copy/v86/master/bios/vgabios.bin"],
];

export async function fetchBios() {
  await mkdir(v86Dir, { recursive: true });

  for (const [name, url] of bios) {
    const file = join(v86Dir, name);
    if (await stat(file).then((s) => s.size > 0, () => false)) continue;

    console.log(`Downloading ${name} ...`);
    const res = await fetch(url);
    if (!res.ok) throw new Error(`Failed to download ${url}: HTTP ${res.status}`);
    await writeFile(file, Buffer.from(await res.arrayBuffer()));
  }
}

if (import.meta.main) {
  await fetchBios();

  if (!Object.values(alpineFiles).every((file) => existsSync(file))) {
    console.error(
      "\nThe Alpine Linux image has not been built yet.\n" +
        "Start Docker, then run:  npm run build:vm\n",
    );
    process.exit(1);
  }
}
