import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { parseDiff, scan } from "./secret-finder.ts";

const leaky = readFileSync(`${import.meta.dirname}/examples/leaky.diff`, "utf8");

test("finds the AWS key and the password, with the right file and line", () => {
  assert.deepEqual(scan(parseDiff(leaky)), [
    { file: "config.ts", line: 2, reason: "AWS access key", secret: "AKIA****" },
    // line 2, not 3: the removed line above it is not counted
    { file: ".env", line: 2, reason: "Hardcoded secret in a variable", secret: "hunt****" },
  ]);
});

test("ignores removed (-) lines", () => {
  // DB_PASSWORD="oldsecret123" is removed in leaky.diff, so it must not be scanned
  const texts = parseDiff(leaky).map((l) => l.text);
  assert.ok(!texts.some((t) => t.includes("oldsecret123")));
});

test("a clean diff gives no findings", () => {
  const clean = [
    "diff --git a/app.ts b/app.ts",
    "--- a/app.ts",
    "+++ b/app.ts",
    "@@ -1 +1,2 @@",
    " const port = 3000;",
    '+const greeting = "hello";',
  ].join("\n");
  assert.deepEqual(scan(parseDiff(clean)), []);
});

// Known limit, kept on purpose as a failing test. "todo" means node --test
// shows it as failing but the run still passes. It passes once the keyword
// rule also accepts unquoted values.
test("KNOWN LIMIT: misses an unquoted .env password", { todo: "keyword rule needs quotes" }, () => {
  const env = [
    "diff --git a/.env b/.env",
    "--- a/.env",
    "+++ b/.env",
    "@@ -0,0 +1 @@",
    "+DB_PASSWORD=hunter2hunter2",
  ].join("\n");
  assert.equal(scan(parseDiff(env)).length, 1);
});
