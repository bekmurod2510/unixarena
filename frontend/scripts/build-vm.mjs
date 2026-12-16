// Builds the Alpine Linux image for the web terminal. Requires Docker.
//
//  1. Docker builds a 32-bit Alpine root filesystem and converts it into the
//     format v86 loads over HTTP (see alpine/Dockerfile).
//  2. The image is booted once here in Node, and the running machine is saved
//     as a snapshot. The browser restores that snapshot instead of booting,
//     which is why the terminal is ready almost immediately.
import { spawnSync } from "node:child_process";
import { rm, writeFile } from "node:fs/promises";
import { setTimeout as sleep } from "node:timers/promises";
import { zstdCompressSync } from "node:zlib";
import { fetchBios } from "./fetch-assets.mjs";
import { createVm } from "./node-vm.mjs";
import { alpineDir, alpineFiles, frontendDir } from "./paths.mjs";
import { Agent } from "../src/vm/agent.ts";
import { CMDLINE, PROMPT } from "../src/vm-config.js";

function docker(...args) {
  const result = spawnSync("docker", args, { cwd: frontendDir, stdio: "inherit" });
  if (result.error) {
    console.error("Could not run Docker. Is Docker Desktop installed and on your PATH?");
    process.exit(1);
  }
  if (result.status !== 0) process.exit(result.status ?? 1);
}

// `npm run build:vm -- --snapshot-only` reuses the existing root filesystem.
if (!process.argv.includes("--snapshot-only")) {
  console.log("== 1/2  Building the Alpine root filesystem with Docker ==");
  docker("info", "--format", "Docker {{.ServerVersion}} is running");
  await rm(alpineDir, { recursive: true, force: true });
  docker("build", "--target", "export", "--output", `type=local,dest=${alpineDir}`, "alpine");
}

console.log("\n== 2/2  Booting once to save a snapshot (takes a minute or two) ==");
await fetchBios();

const emulator = createVm({
  // init_on_free zeroes freed memory, so the snapshot compresses well.
  cmdline: CMDLINE + " init_on_free=on",
});
const agent = new Agent(emulator);

const timeout = setTimeout(() => {
  console.error("\nThe VM did not reach a shell prompt within 10 minutes.");
  process.exit(1);
}, 10 * 60 * 1000);

let output = "";
let booted = false;

emulator.add_listener("serial0-output-byte", (byte) => {
  const char = String.fromCharCode(byte);
  process.stdout.write(char);
  if (booted) return;

  output = (output + char).slice(-PROMPT.length);
  if (output !== PROMPT) return;
  booted = true;
  clearTimeout(timeout);
  void saveSnapshot();
});

async function saveSnapshot() {
  // Flush and drop caches so the snapshot is as small as possible. Going through
  // the agent also proves it is up, and keeps this out of the shell's history.
  await agent.run("sync; echo 3 > /proc/sys/vm/drop_caches");
  await sleep(5000);

  const state = new Uint8Array(await emulator.save_state());
  const compressed = zstdCompressSync(state);
  await writeFile(alpineFiles.state, compressed);
  console.log(`\n\nSnapshot saved: ${(compressed.length / 1024 / 1024).toFixed(1)} MB`);
  console.log("Done. Start the app with:  npm run dev");
  await emulator.destroy();
  process.exit(0);
}
