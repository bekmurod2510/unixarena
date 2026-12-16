import type { Challenge } from "../challenges/engine";

const COLORS = { easy: "text-emerald-400", medium: "text-amber-400", hard: "text-rose-400" };

export default function Difficulty({ level }: { level: Challenge["difficulty"] }) {
  return <span className={`text-sm capitalize ${COLORS[level]}`}>{level}</span>;
}
