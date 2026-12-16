import type { Challenge } from "../challenges/engine";
import Difficulty from "./Difficulty";

interface Props {
  challenges: Challenge[];
  currentId: string;
  solved: ReadonlySet<string>;
  onSelect: (id: string) => void;
}

export default function ChallengeList({ challenges, currentId, solved, onSelect }: Props) {
  return (
    <ol className="p-3">
      {challenges.map(({ id, title, module, difficulty }, index) => (
        <li key={id}>
          <button
            onClick={() => onSelect(id)}
            aria-current={id === currentId}
            className="flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-slate-800 aria-[current=true]:bg-slate-800"
          >
            <span
              className={`grid size-7 shrink-0 place-items-center rounded-full text-sm ${
                solved.has(id) ? "bg-emerald-500 font-bold text-slate-950" : "border border-slate-600 text-slate-400"
              }`}
            >
              {solved.has(id) ? <span aria-label="Solved">✓</span> : index + 1}
            </span>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium text-slate-100">{title}</span>
              <span className="block text-sm text-slate-400">{module}</span>
            </span>
            <Difficulty level={difficulty} />
          </button>
        </li>
      ))}
    </ol>
  );
}
