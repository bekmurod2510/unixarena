// Proves that every challenge works, in the same VM the browser uses:
//  - a fresh machine does not pass, and every failed check says why
//  - the reference solution passes every check
//  - the known wrong solution does not
// Run one challenge with:  npm run test:challenges -- <id>
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";
import { createVm } from "./node-vm.mjs";
import { alpineFiles, frontendDir } from "./paths.mjs";
import { grade, parseChallenge, setUp } from "../src/challenges/engine.ts";
import { Agent } from "../src/vm/agent.ts";

const dir = join(frontendDir, "challenges");
const only = process.argv[2];
let failures = 0;

/** Sets the challenge up on a fresh machine, runs `script` on it, then grades it. */
async function attempt(challenge, script) {
  const emulator = createVm({ initial_state: { url: alpineFiles.state } });
  const agent = new Agent(emulator);
  await new Promise((resolve) => emulator.add_listener("emulator-started", resolve));
  try {
    await setUp(agent, challenge);
    if (script) await agent.run(script);
    const start = performance.now();
    const results = await grade(agent, challenge);
    return { results, ms: Math.round(performance.now() - start) };
  } finally {
    await emulator.destroy();
  }
}

function expect(ok, label, results) {
  console.log(`  ${ok ? "ok  " : "FAIL"} ${label}`);
  if (ok) return;
  failures++;
  for (const { status, name, message } of results) console.log(`         [${status}] ${name}: ${message}`);
}

const allPass = (results) => results.every((r) => r.status === "pass");
const explained = (results) => results.every((r) => r.status === "pass" || (r.status === "fail" && r.message));

for (const file of readdirSync(dir).filter((name) => name.endsWith(".yaml")).sort()) {
  const challenge = parseChallenge(readFileSync(join(dir, file), "utf8"), file);
  if (only && challenge.id !== only) continue;
  console.log(challenge.id);

  const fresh = await attempt(challenge);
  expect(!allPass(fresh.results) && explained(fresh.results), "a fresh machine does not pass", fresh.results);

  const solved = await attempt(challenge, challenge.solution);
  expect(allPass(solved.results), `the solution passes (graded in ${solved.ms} ms)`, solved.results);

  const wrong = await attempt(challenge, challenge.wrong);
  expect(!allPass(wrong.results) && explained(wrong.results), "the wrong solution does not pass", wrong.results);
}

console.log(failures ? `\n${failures} problem(s) found` : "\nAll challenges work");
// Not process.exit(): on Windows that can crash Node while a VM is still closing.
process.exitCode = failures ? 1 : 0;
