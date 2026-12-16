// The challenge format, and how a challenge is set up and graded in the VM.
// Also used by scripts/test-challenges.mjs, so keep it free of browser APIs and
// of syntax Node cannot strip.
import { parse } from "yaml";
import type { Agent } from "../vm/agent";

export interface Check {
  name: string;
  /** Bash. Calls `fail "reason"` when the machine is not in the wanted state. */
  run: string;
}

export interface Challenge {
  id: string;
  title: string;
  module: string;
  difficulty: "easy" | "medium" | "hard";
  /** Markdown. */
  description: string;
  hints: string[];
  /** Bash that builds the starting state. */
  setup: string;
  checks: Check[];
  /** Reference solution: passes every check. */
  solution: string;
  /** A plausible wrong solution: fails at least one check. */
  wrong: string;
}

export interface CheckResult {
  name: string;
  /** "error" means the check could not run, so it says nothing about the solution. */
  status: "pass" | "fail" | "error";
  message: string;
}

const FIELDS = [
  "id", "title", "module", "difficulty", "description",
  "hints", "setup", "checks", "solution", "wrong",
] as const;

export function parseChallenge(yaml: string, file: string): Challenge {
  const challenge = parse(yaml);
  for (const field of FIELDS) {
    if (!challenge?.[field]) throw new Error(`${file}: missing "${field}"`);
  }
  return challenge;
}

export async function setUp(agent: Agent, challenge: Challenge): Promise<void> {
  const { code, output } = await agent.run(`set -e\n${challenge.setup}`);
  if (code !== 0) throw new Error(`Setup of "${challenge.id}" failed: ${output}`);
}

const FAIL_CODE = 10;
const PRELUDE = `fail() { echo "$*"; exit ${FAIL_CODE}; }\n`;

export async function grade(agent: Agent, challenge: Challenge): Promise<CheckResult[]> {
  const results: CheckResult[] = [];
  for (const { name, run } of challenge.checks) {
    const { code, output } = await agent.run(`${PRELUDE}${run}\nexit 0`);
    const status = code === 0 ? "pass" : code === FAIL_CODE ? "fail" : "error";
    const message =
      status === "error" ? `This check could not run. Reset the machine and try again. ${output}` : output;
    results.push({ name, status, message: status === "pass" ? "" : message });
  }
  return results;
}
