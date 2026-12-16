import { join } from "node:path";
import { V86 } from "v86";
import { HARDWARE } from "../src/vm-config.js";
import { alpineFiles, frontendDir, v86Dir } from "./paths.mjs";

/** The same virtual machine as the web terminal, running in Node. */
export function createVm(options) {
  return new V86({
    wasm_path: join(frontendDir, "node_modules", "v86", "build", "v86.wasm"),
    bios: { url: join(v86Dir, "seabios.bin") },
    vga_bios: { url: join(v86Dir, "vgabios.bin") },
    filesystem: { basefs: alpineFiles.fsJson, baseurl: alpineFiles.rootfs + "/" },
    ...HARDWARE,
    autostart: true,
    ...options,
  });
}
