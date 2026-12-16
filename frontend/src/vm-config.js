// Settings shared by the web terminal and the Node scripts in scripts/.
// A snapshot only restores into a VM configured the same way it was saved,
// so every side must read these from one place. Plain JS so Node can import it.

/** Kernel command line: mount the root filesystem over 9p. */
export const CMDLINE =
  "rw root=host9p rootfstype=9p rootflags=trans=virtio,cache=loose modules=virtio_pci tsc=reliable";

/** v86 options that define the virtual hardware. */
export const HARDWARE = {
  memory_size: 256 * 1024 * 1024,
  bzimage_initrd_from_filesystem: true,
  cmdline: CMDLINE,
  // Second serial port, used by src/vm/agent.ts. The first is the terminal.
  uart1: true,
};

/** Shell prompt Alpine prints when it is ready for input. */
export const PROMPT = "localhost:~# ";
