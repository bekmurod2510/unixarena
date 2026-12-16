import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

export const frontendDir = join(dirname(fileURLToPath(import.meta.url)), "..");
export const v86Dir = join(frontendDir, "public", "v86");
export const alpineDir = join(v86Dir, "alpine");

/** Files the web terminal needs from the Alpine build. */
export const alpineFiles = {
  fsJson: join(alpineDir, "fs.json"),
  rootfs: join(alpineDir, "rootfs"),
  state: join(alpineDir, "state.bin.zst"),
};
