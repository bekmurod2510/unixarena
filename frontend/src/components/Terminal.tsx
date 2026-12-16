import { useEffect, useRef, useState } from "react";
import { Terminal as XTerm } from "@xterm/xterm";
import { FitAddon } from "@xterm/addon-fit";
import "@xterm/xterm/css/xterm.css";
import { V86 } from "v86";
import wasmUrl from "v86/build/v86.wasm?url";
import { setUp, type Challenge } from "../challenges/engine";
import { Agent } from "../vm/agent";
import { HARDWARE } from "../vm-config.js";

interface Props {
  challenge: Challenge;
  /** Called when the challenge is set up and the learner can start typing. */
  onReady: (agent: Agent) => void;
}

/**
 * Alpine Linux running in the browser, prepared for one challenge.
 * Every mount is a fresh machine: change the `key` to reset it.
 */
export default function Terminal({ challenge, onReady }: Props) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [status, setStatus] = useState<"starting" | "ready" | "failed">("starting");

  useEffect(() => {
    const container = containerRef.current!;

    const term = new XTerm({
      cursorBlink: true,
      fontFamily: "Consolas, 'Cascadia Mono', Menlo, monospace",
      fontSize: 15,
      theme: { background: "#0d1117" },
    });
    const fit = new FitAddon();
    term.loadAddon(fit);
    term.open(container);
    fit.fit();

    // The VM does not boot here. It restores a snapshot of an already booted
    // machine (built by `npm run build:vm`), and fetches files from the Alpine
    // root filesystem over HTTP the first time each one is used.
    const emulator = new V86({
      wasm_path: wasmUrl,
      bios: { url: "/v86/seabios.bin" },
      vga_bios: { url: "/v86/vgabios.bin" },
      filesystem: {
        basefs: "/v86/alpine/fs.json",
        baseurl: "/v86/alpine/rootfs/",
      },
      ...HARDWARE,
      initial_state: { url: "/v86/alpine/state.bin.zst" },
      // Started below. With autostart, a VM destroyed while it is still loading
      // would start anyway and keep running unseen.
      autostart: false,
      disable_keyboard: true,
      disable_mouse: true,
    });
    const agent = new Agent(emulator);

    let disposed = false;
    let loaded = false;
    let ready = false;

    // Linux cannot see the size of a serial terminal, so we tell it. Going
    // through the agent keeps this out of whatever the learner is running.
    const syncSize = () =>
      agent.run(`stty -F /dev/ttyS0 rows ${term.rows} cols ${term.cols}`).catch(() => {});

    emulator.add_listener("emulator-loaded", () => {
      loaded = true;
      if (disposed) void emulator.destroy();
      else void emulator.run();
    });

    emulator.add_listener("emulator-started", async () => {
      try {
        await setUp(agent, challenge);
        await syncSize();
        if (disposed) return;
        ready = true;
        send("\x0c"); // Ctrl+L: the shell clears the screen and prints its prompt.
        setStatus("ready");
        term.focus();
        onReady(agent);
      } catch (error) {
        if (disposed) return;
        console.error(error);
        setStatus("failed");
      }
    });

    emulator.add_listener("serial0-output-byte", (byte: number) => {
      if (!disposed) term.write(Uint8Array.of(byte));
    });

    const encoder = new TextEncoder();
    const send = (text: string) => emulator.serial_send_bytes(0, encoder.encode(text));
    const input = term.onData((data) => {
      if (ready) send(data);
    });

    let resizeTimer = 0;
    const resizeObserver = new ResizeObserver(() => {
      const { rows, cols } = term;
      fit.fit();
      if (!ready || (term.rows === rows && term.cols === cols)) return;
      clearTimeout(resizeTimer);
      resizeTimer = window.setTimeout(syncSize, 150);
    });
    resizeObserver.observe(container);

    return () => {
      disposed = true;
      clearTimeout(resizeTimer);
      resizeObserver.disconnect();
      input.dispose();
      if (loaded) void emulator.destroy();
      term.dispose();
    };
    // The parent remounts this component with a new `key` for another challenge.
  }, []);

  return (
    <div className="relative h-full p-3">
      {/* No padding on this one: the fit addon would count it as usable space. */}
      <div ref={containerRef} className="h-full" />
      {status !== "ready" && (
        <div role="status" className="absolute inset-0 grid place-items-center bg-[#0d1117] text-slate-400">
          {status === "starting"
            ? "Starting your Linux machine…"
            : "The Linux machine could not start. Try Reset machine."}
        </div>
      )}
    </div>
  );
}
