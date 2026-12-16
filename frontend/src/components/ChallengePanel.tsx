import { useState } from "react";
import type { Challenge, CheckResult } from "../challenges/engine";
import Difficulty from "./Difficulty";
import Markdown from "./Markdown";

interface Props {
  challenge: Challenge;
  /** Results of the last check, or null when there are none yet. */
  results: CheckResult[] | null;
  solved: boolean;
}

const ICONS = {
  todo: { symbol: "", label: "Not checked", style: "border border-slate-600" },
  pass: { symbol: "✓", label: "Passed", style: "bg-emerald-500 text-slate-950" },
  fail: { symbol: "✕", label: "Failed", style: "bg-rose-500 text-slate-950" },
  error: { symbol: "!", label: "Could not be checked", style: "bg-amber-400 text-slate-950" },
};

/** The task, its checks with the latest verdicts, and hints. */
export default function ChallengePanel({ challenge, results, solved }: Props) {
  const [hintsShown, setHintsShown] = useState(0);
  const { title, module, difficulty, description, checks, hints, solution } = challenge;
  const passed = results?.filter((r) => r.status === "pass").length;

  return (
    <article className="space-y-7 p-6">
      <header>
        <p className="flex gap-3 text-sm text-slate-400">
          {module} <Difficulty level={difficulty} />
        </p>
        <h1 className="mt-1 text-2xl font-semibold text-slate-50">{title}</h1>
      </header>

      <Markdown text={description} />

      <section>
        <h2 className="mb-3 flex justify-between font-semibold text-slate-100">
          Checks
          {results && (
            <span className="font-normal text-slate-400">
              {passed} of {checks.length} passed
            </span>
          )}
        </h2>
        <ul className="space-y-3" aria-live="polite">
          {checks.map(({ name }, index) => {
            const result = results?.[index];
            const icon = ICONS[result?.status ?? "todo"];
            return (
              <li key={name} className="flex gap-3">
                <span
                  role="img"
                  aria-label={icon.label}
                  className={`mt-0.5 grid size-5 shrink-0 place-items-center rounded-full text-xs font-bold ${icon.style}`}
                >
                  {icon.symbol}
                </span>
                <div className="min-w-0">
                  <p className="text-slate-200">{name}</p>
                  {result?.message && (
                    <p className="mt-0.5 text-sm break-words whitespace-pre-wrap text-rose-300">
                      {result.message}
                    </p>
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      <section>
        <h2 className="mb-3 font-semibold text-slate-100">Hints</h2>
        <ol className="mb-3 list-decimal space-y-2 pl-5 text-slate-300">
          {hints.slice(0, hintsShown).map((hint) => (
            <li key={hint}>
              <Markdown text={hint} inline />
            </li>
          ))}
        </ol>
        {hintsShown < hints.length && (
          <button
            onClick={() => setHintsShown(hintsShown + 1)}
            className="cursor-pointer rounded-md border border-slate-600 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
          >
            {hintsShown === 0 ? "Show a hint" : "Show another hint"} ({hints.length - hintsShown} left)
          </button>
        )}
      </section>

      {solved && (
        <details>
          <summary className="cursor-pointer font-semibold text-slate-100">Compare with our solution</summary>
          <pre className="mt-3 overflow-x-auto rounded-md bg-slate-950 p-3 text-sm text-slate-200">{solution}</pre>
        </details>
      )}
    </article>
  );
}
