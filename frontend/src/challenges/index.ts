import { parseChallenge } from "./engine";

const files = import.meta.glob<string>("../../challenges/*.yaml", {
  query: "?raw",
  import: "default",
  eager: true,
});

/** Every challenge, in file name order. */
export const challenges = Object.entries(files)
  .sort(([a], [b]) => a.localeCompare(b))
  .map(([file, yaml]) => parseChallenge(yaml, file));
