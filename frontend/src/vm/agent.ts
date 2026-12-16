// Runs scripts inside the VM without touching the learner's terminal.
// The other side of this protocol is alpine/arena-agent. Also used by the Node
// scripts, so keep it free of browser APIs and of syntax Node cannot strip.
import type { V86 } from "v86";

export interface RunResult {
  code: number;
  output: string;
}

/** Longer than the 20 s limit the agent puts on each script. */
const TIMEOUT_MS = 30_000;

export class Agent {
  private readonly emulator: V86;
  private readonly pending = new Map<string, (result: RunResult) => void>();
  // Never reuse an id the snapshot has seen: the kernel caches file names, and
  // would report a reused one as deleted.
  private nextId = Date.now();
  private line = "";

  constructor(emulator: V86) {
    this.emulator = emulator;
    emulator.add_listener("serial1-output-byte", (byte: number) => {
      const char = String.fromCharCode(byte);
      if (char !== "\n") {
        this.line += char;
        return;
      }
      const [id, code, output = ""] = this.line.trim().split(" ");
      this.line = "";
      this.pending.get(id)?.({ code: Number(code), output: decodeBase64(output).trim() });
    });
  }

  /** Runs a bash script as root and resolves with its exit code and output. */
  async run(script: string): Promise<RunResult> {
    const id = String(this.nextId++);
    await this.emulator.create_file(`/var/lib/arena/${id}.sh`, new TextEncoder().encode(script));

    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        this.pending.delete(id);
        reject(new Error("The Linux machine is not responding."));
      }, TIMEOUT_MS);

      this.pending.set(id, (result) => {
        clearTimeout(timer);
        this.pending.delete(id);
        resolve(result);
      });
      this.emulator.serial_send_bytes(1, new TextEncoder().encode(`${id}\n`));
    });
  }
}

function decodeBase64(text: string): string {
  return new TextDecoder().decode(Uint8Array.from(atob(text), (char) => char.charCodeAt(0)));
}
