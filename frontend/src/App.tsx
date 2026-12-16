import { useEffect, useRef, useState } from "react";
import { challenges } from "./challenges";
import { grade, type CheckResult } from "./challenges/engine";
import ChallengeList from "./components/ChallengeList";
import ChallengePanel from "./components/ChallengePanel";
import Terminal from "./components/Terminal";
import { loadSolved, saveSolved } from "./progress";
import type { Agent } from "./vm/agent";

/** The challenge in the URL (`#lost-config`), so links and reloads keep it. */
function challengeFromUrl() {
  const id = location.hash.slice(1);
  return challenges.find((c) => c.id === id) ?? challenges[0];
}

export default function App() {
  const [challenge, setChallenge] = useState(challengeFromUrl);
  const [machine, setMachine] = useState(0);
  const [agent, setAgent] = useState<Agent | null>(null);
  const currentAgent = useRef(agent);
  currentAgent.current = agent;
  const [results, setResults] = useState<CheckResult[] | null>(null);
  const [checking, setChecking] = useState(false);
  const [error, setError] = useState("");
  const [solved, setSolved] = useState(loadSolved);
  const [listOpen, setListOpen] = useState(false);

  /** Starts a fresh machine. Also drops everything that belonged to the old one. */
  function resetMachine() {
    setMachine((n) => n + 1);
    setAgent(null);
    setResults(null);
    setChecking(false);
    setError("");
  }

  useEffect(() => {
    const onHashChange = () => {
      setChallenge(challengeFromUrl());
      setListOpen(false);
      resetMachine();
    };
    window.addEventListener("hashchange", onHashChange);
    return () => window.removeEventListener("hashchange", onHashChange);
  }, []);

  useEffect(() => {
    document.title = `${challenge.title} · UnixArena`;
  }, [challenge]);

  function select(id: string) {
    if (id === challenge.id) setListOpen(false);
    else location.hash = id;
  }

  async function check() {
    if (!agent) return;
    setChecking(true);
    setError("");
    let graded: CheckResult[] | null = null;
    let problem = "";
    try {
      graded = await grade(agent, challenge);
    } catch {
      problem = "The Linux machine is not responding. Reset it and try again.";
    }
    // Ignore the verdict if the machine was replaced while it was being checked.
    if (currentAgent.current !== agent) return;
    setChecking(false);
    setError(problem);
    setResults(graded);
    if (graded?.every((r) => r.status === "pass")) setSolved(saveSolved(solved, challenge.id));
  }

  const index = challenges.indexOf(challenge);
  const next = challenges[index + 1];
  const allPassed = results?.every((r) => r.status === "pass") ?? false;

  return (
    <div className="flex h-full flex-col text-slate-300">
      <header className="flex items-center justify-between border-b border-slate-800 px-6 py-3">
        <p className="text-lg font-bold text-slate-50">
          Unix<span className="text-emerald-400">Arena</span>
        </p>
        <button
          onClick={() => setListOpen(!listOpen)}
          aria-expanded={listOpen}
          className="cursor-pointer rounded-md border border-slate-600 px-3 py-1.5 text-sm text-slate-200 hover:bg-slate-800"
        >
          {listOpen ? "Back to the challenge" : `All challenges (${solved.size} of ${challenges.length} solved)`}
        </button>
      </header>

      <main className="flex min-h-0 flex-1 flex-col md:flex-row">
        <section className="flex min-h-0 flex-1 flex-col border-slate-800 md:max-w-[460px] md:border-r">
          <div className="min-h-0 flex-1 overflow-y-auto">
            {listOpen ? (
              <ChallengeList challenges={challenges} currentId={challenge.id} solved={solved} onSelect={select} />
            ) : (
              <ChallengePanel
                key={challenge.id}
                challenge={challenge}
                results={results}
                solved={solved.has(challenge.id)}
              />
            )}
          </div>

          <footer className="border-t border-slate-800 px-6 py-4">
            {error && <p role="alert" className="mb-3 text-rose-300">{error}</p>}
            {allPassed && (
              <p role="status" className="mb-3 font-semibold text-emerald-400">
                Solved! {next ? "Ready for the next one?" : "That was the last challenge."}
              </p>
            )}
            <div className="flex gap-3">
              {allPassed && next ? (
                <button onClick={() => select(next.id)} className={PRIMARY}>
                  Next challenge
                </button>
              ) : (
                <button onClick={check} disabled={!agent || checking} className={PRIMARY}>
                  {checking ? "Checking…" : "Check my work"}
                </button>
              )}
              <button
                onClick={resetMachine}
                className="cursor-pointer rounded-md border border-slate-600 px-4 py-2 text-slate-200 hover:bg-slate-800"
              >
                Reset machine
              </button>
            </div>
          </footer>
        </section>

        <section aria-label="Terminal" className="min-h-0 min-w-0 flex-1">
          <Terminal key={`${challenge.id}:${machine}`} challenge={challenge} onReady={setAgent} />
        </section>
      </main>
    </div>
  );
}

const PRIMARY =
  "flex-1 cursor-pointer rounded-md bg-emerald-500 px-4 py-2 font-semibold text-slate-950 hover:bg-emerald-400 disabled:cursor-default disabled:opacity-50";
