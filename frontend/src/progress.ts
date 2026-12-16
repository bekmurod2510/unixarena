// Which challenges are solved, remembered in this browser.
const KEY = "unixarena.solved";

export function loadSolved(): ReadonlySet<string> {
  try {
    return new Set(JSON.parse(localStorage.getItem(KEY) ?? "[]"));
  } catch {
    return new Set();
  }
}

export function saveSolved(solved: ReadonlySet<string>, id: string): ReadonlySet<string> {
  const updated = new Set(solved).add(id);
  localStorage.setItem(KEY, JSON.stringify([...updated]));
  return updated;
}
