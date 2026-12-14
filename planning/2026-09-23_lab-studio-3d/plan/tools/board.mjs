// Prints the state of every stage and writes BOARD.md beside the plan.
//
//   node "C:\Users\EmilJivishov\Projects\Lab_studio\tmp\lab-studio-3d-plan\tools\board.mjs"
//
// It only reads: stages/*.md (title and the "Needs" line), status/*.md (the
// fixed fields at the top), PLAN.md (the "What each stage needs" list and the
// "One session at a time" order) and DECISIONS_FOR_EMIL.md (the answers). It
// writes BOARD.md and nothing else. Run it from anywhere.
//
// It also checks the plan against itself and lists what it finds under
// "Problems with the plan folder itself": a brief whose "Needs" line disagrees
// with PLAN.md, a need that names a stage or an answer that does not exist, and
// an order in PLAN.md that puts a stage before something it needs.

import { existsSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const read = (path) => readFileSync(path, "utf8").replace(/\r\n/g, "\n");
const STALE_HOURS = 2;

// ---- stage briefs: title and what each stage needs --------------------------

const stages = readdirSync(join(root, "stages"))
  .filter((name) => /^S\d\d-.*\.md$/.test(name))
  .sort()
  .map((name) => {
    const text = read(join(root, "stages", name));
    const needsLine = (text.match(/^- \*\*Needs:\*\*(.*)$/m) ?? [, ""])[1];
    return {
      id: name.slice(0, 3),
      title: (text.match(/^# S\d\d (.+)$/m) ?? [, name])[1].trim(),
      brief: `stages/${name}`,
      ...bindingNeeds(needsLine),
    };
  });

// Only the first sentence of a "needs" line is binding. Later sentences say
// "better after", or what one half of a stage needs.
function bindingNeeds(line) {
  const binding = line.split(/\.\s/)[0];
  return {
    needsStages: [...new Set(binding.match(/\bS\d\d\b/g) ?? [])].sort(),
    needsAnswers: [...new Set(binding.match(/\bB\d+\b/g) ?? [])].sort(),
  };
}

// ---- the order to take stages in, and the needs list, from PLAN.md ----------

const planText = read(join(root, "PLAN.md"));
const section = (heading) => (planText.split(new RegExp(`^### ${heading}\\s*$`, "m"))[1] ?? "").split(/^#{2,3} /m)[0];
const orderParagraph = section("One session at a time");
const planned = [...new Set(orderParagraph.match(/\bS\d\d\b/g) ?? [])];
const order = [...planned, ...stages.map((stage) => stage.id).filter((id) => !planned.includes(id))];
const rank = (id) => order.indexOf(id);

const planNeeds = {};
for (const line of section("What each stage needs").split("\n")) {
  const match = line.match(/^- (S\d\d): (.*)$/);
  if (match) planNeeds[match[1]] = bindingNeeds(match[2]);
}

// ---- Emil's answers ---------------------------------------------------------

const answers = {};
{
  let current = null;
  for (const line of read(join(root, "DECISIONS_FOR_EMIL.md")).split("\n")) {
    const heading = line.match(/^\*\*([ABC]\d+)\./);
    if (heading) current = heading[1];
    const answer = line.match(/^Answer:(.*)$/);
    if (answer && current) {
      answers[current] = answer[1].trim();
      current = null;
    }
  }
}

// ---- status files -----------------------------------------------------------

const statusDir = join(root, "status");
const field = (text, name) => (text.match(new RegExp(`^${name}:[ \\t]*(.*)$`, "m")) ?? [, ""])[1].trim();
const statusFiles = existsSync(statusDir) ? readdirSync(statusDir).filter((name) => /^S\d\d.*\.md$/.test(name)).sort() : [];
const statuses = statusFiles.map((name) => {
  const text = read(join(statusDir, name));
  return {
    file: `status/${name}`,
    key: name.replace(/\.md$/, ""),
    stage: name.slice(0, 3),
    heading: (text.match(/^# (.+)$/m) ?? [, name])[1].trim(),
    state: field(text, "State").toLowerCase() || "unknown",
    owner: field(text, "Owner"),
    updated: field(text, "Updated"),
    seat: field(text, "Seat"),
    lastCommit: field(text, "Last commit"),
    nextStep: field(text, "Next step"),
    inFlight: field(text, "In flight"),
    waitingOn: field(text, "Waiting on"),
  };
});
const mainStatus = (id) => statuses.find((status) => status.key === id);
const isDone = (id) => mainStatus(id)?.state === "done";

const hoursSince = (stamp) => {
  const match = stamp.match(/(\d{4}-\d{2}-\d{2})[ T](\d{2}:\d{2})/);
  if (!match) return null;
  const then = new Date(`${match[1]}T${match[2]}:00`);
  return Number.isNaN(then.getTime()) ? null : (Date.now() - then.getTime()) / 3_600_000;
};

// ---- the board --------------------------------------------------------------

const out = [];
const say = (line = "") => out.push(line);
const now = new Date();
const pad = (n) => String(n).padStart(2, "0");
const stamp = `${now.getFullYear()}-${pad(now.getMonth() + 1)}-${pad(now.getDate())} ${pad(now.getHours())}:${pad(now.getMinutes())}`;

say("# Board");
say();
say(`Generated ${stamp} by tools/board.mjs. Do not edit; edit the status files and run the script again.`);
say();

const problems = [];
for (const stage of stages) if (!mainStatus(stage.id)) problems.push(`${stage.id} has a brief but no status file. Run tools/new-status.mjs.`);

// The plan checked against itself.
const same = (a, b) => a.length === b.length && a.every((item, index) => item === b[index]);
const list = (items) => (items.length > 0 ? items.join(", ") : "nothing");
for (const stage of stages) {
  const inPlan = planNeeds[stage.id];
  if (!inPlan) {
    problems.push(`${stage.id} is missing from PLAN.md, "What each stage needs".`);
  } else if (!same(inPlan.needsStages, stage.needsStages) || !same(inPlan.needsAnswers, stage.needsAnswers)) {
    problems.push(
      `${stage.id}: the brief needs ${list([...stage.needsStages, ...stage.needsAnswers])}, but PLAN.md says ${list([...inPlan.needsStages, ...inPlan.needsAnswers])}. Make them agree before anyone starts it.`,
    );
  }
  for (const id of stage.needsStages) {
    if (!stages.some((other) => other.id === id)) problems.push(`${stage.id} needs ${id}, which has no brief.`);
    else if (id === stage.id) problems.push(`${stage.id} says it needs itself.`);
    else if (planned.includes(stage.id) && rank(id) > rank(stage.id)) problems.push(`PLAN.md, "One session at a time", puts ${stage.id} before ${id}, which it needs.`);
  }
  for (const id of stage.needsAnswers) if (!(id in answers)) problems.push(`${stage.id} needs Emil's answer to ${id}, which is not in DECISIONS_FOR_EMIL.md.`);
}
for (const id of Object.keys(planNeeds)) if (!stages.some((stage) => stage.id === id)) problems.push(`PLAN.md lists needs for ${id}, which has no brief.`);

// An answer that is filled in is not always a yes. Show it wherever a stage relies on it.
const answerLines = (stage) =>
  stage.needsAnswers.filter((id) => answers[id]).map((id) => `  - Emil's answer to ${id}: ${answers[id]} (If that is not a clear yes, do not start; ask him.)`);
for (const status of statuses) {
  if (!stages.some((stage) => stage.id === status.stage)) problems.push(`${status.file} has no brief in stages/.`);
  const known = ["not started", "in progress", "ready to merge", "waiting for emil", "blocked", "done"];
  if (!known.includes(status.state)) problems.push(`${status.file} has an unknown State: "${status.state}".`);
}

const active = statuses.filter((status) => ["in progress", "ready to merge", "waiting for emil", "blocked"].includes(status.state));
say("## In hand");
say();
if (active.length === 0) say("Nothing is in progress.");
for (const status of active) {
  say(`- **${status.heading}**: ${status.state}. Owner: ${status.owner || "not written"}. Updated: ${status.updated || "not written"}.`);
  if (status.seat) say(`  - Seat: ${status.seat}`);
  if (status.lastCommit) say(`  - Last commit: ${status.lastCommit}`);
  if (status.nextStep) say(`  - Next step: ${status.nextStep}`);
  if (status.inFlight && status.inFlight.toLowerCase() !== "nothing") say(`  - In flight: ${status.inFlight}`);
  if (status.waitingOn && status.waitingOn.toLowerCase() !== "nothing") say(`  - Waiting on: ${status.waitingOn}`);
  if (status.state === "in progress") {
    const hours = hoursSince(status.updated);
    if (hours === null) say("  - The Updated field cannot be read as a date and time. Treat the stage as held until you have checked its seat.");
    else if (hours >= STALE_HOURS) say(`  - No status update for ${hours.toFixed(1)} hours. If no file in its seat has changed for ${STALE_HOURS} hours either, it may be taken over (WORKING_RULES.md, "Taking over").`);
  }
  if (status.state === "ready to merge") say("  - Merge it into the main line from seat A at a commit point (WORKING_RULES.md, \"The two seats\").");
}
say();

const notStarted = stages
  .filter((stage) => (mainStatus(stage.id)?.state ?? "not started") === "not started")
  .sort((a, b) => rank(a.id) - rank(b.id))
  .map((stage) => ({
    ...stage,
    missingStages: stage.needsStages.filter((id) => !isDone(id)),
    missingAnswers: stage.needsAnswers.filter((id) => !answers[id]),
  }));

const free = notStarted.filter((stage) => stage.missingStages.length === 0 && stage.missingAnswers.length === 0);
const askFirst = notStarted.filter((stage) => stage.missingStages.length === 0 && stage.missingAnswers.length > 0);
const waiting = notStarted.filter((stage) => stage.missingStages.length > 0);

// The one stage a session told "take the next free one" should take.
say("## Take this next");
say();
const next = notStarted.find((stage) => stage.missingStages.length === 0);
if (!next) {
  say(active.length > 0 ? "Nothing new can start until a stage in hand finishes. Continue one of those if its owner has stopped." : "Every stage is done or held.");
} else if (next.missingAnswers.length > 0) {
  say(`**${next.id} ${next.title}** (${next.brief}), but first ask Emil for his answer to ${next.missingAnswers.join(", ")} in DECISIONS_FOR_EMIL.md. The brief says how.`);
} else {
  say(`**${next.id} ${next.title}** (${next.brief}).`);
  for (const line of answerLines(next)) say(line);
}
if (active.some((status) => status.state === "in progress")) {
  say();
  say("A stage is already in progress. A second session must use the other seat and choose a stage that can run beside it (PLAN.md, \"Two sessions at a time\"; each brief has a \"Runs beside\" line).");
}
say();

say("## Free to take now, in the plan's order");
say();
if (free.length === 0) say("None.");
for (const stage of free) {
  say(`- **${stage.id} ${stage.title}** (${stage.brief})`);
  for (const line of answerLines(stage)) say(line);
}
say();

say("## Free once Emil has answered");
say();
if (askFirst.length === 0) say("None.");
for (const stage of askFirst) {
  say(`- **${stage.id} ${stage.title}**: needs his answer to ${stage.missingAnswers.join(", ")} in DECISIONS_FOR_EMIL.md. Ask him in the conversation, with the recommendation first.`);
}
say();

say("## Waiting for other stages");
say();
if (waiting.length === 0) say("None.");
for (const stage of waiting) {
  const extra = stage.missingAnswers.length > 0 ? `, and Emil's answer to ${stage.missingAnswers.join(", ")}` : "";
  say(`- ${stage.id} ${stage.title}: needs ${stage.missingStages.join(", ")}${extra}`);
}
say();

const done = statuses.filter((status) => status.state === "done");
say("## Done");
say();
if (done.length === 0) say("Nothing yet.");
for (const status of done) say(`- ${status.heading}${status.lastCommit ? ` (last commit ${status.lastCommit})` : ""}`);
say();

say("## Emil's answers");
say();
for (const id of Object.keys(answers)) say(`- ${id}: ${answers[id] || "not answered"}`);
say();

if (problems.length > 0) {
  say("## Problems with the plan folder itself");
  say();
  for (const problem of problems) say(`- ${problem}`);
  say();
}

const text = `${out.join("\n").trimEnd()}\n`;
writeFileSync(join(root, "BOARD.md"), text, "utf8");
process.stdout.write(text);
