import { readFileSync } from "node:fs";
import { execFileSync } from "node:child_process";

// type : add line
// type : finding

type AddedLine = { file: string; line: number; text: string };
type Finding = { file: string; line: number; reason: string; secret: string };

//rules 
// group 1, if a rule has one, is the secret value; otherwise the whole match is
const RULES: { reason: string; pattern: RegExp }[] = [
  { reason: "AWS access key", pattern: /\b(AKIA[0-9A-Z]{16})\b/ },
  { reason: "GitHub token", pattern: /\b((?:ghp|gho|ghu|ghs|ghr)_[A-Za-z0-9]{36}|github_pat_[A-Za-z0-9_]{22,})\b/ },
  { reason: "Private key", pattern: /-----BEGIN [A-Z ]*PRIVATE KEY-----/ },
  // password / secret / token / api_key (also DB_PASSWORD, "api-key": ...) set to a quoted value
  { reason: "Hardcoded secret in a variable", pattern: /(?:password|secret|token|api[_-]?key)\w*["']?\s*[:=]\s*["']([^"']+)["']/i },
];

// a file path, //
// CLI args -> diff text. Every input becomes the same diff text:
//   <file>           read the file
//   -                read stdin
//   --commit <hash>  git show <hash>
//   --working        git diff HEAD (staged + unstaged)
export function getDiff(args: string[]): string {
  const [mode, value] = args;
  // git gets an argument list, no shell, so the hash can't run as a command.
  // maxBuffer: the default 1 MB would throw on a big commit.
  const git = (gitArgs: string[]) =>
    execFileSync("git", gitArgs, { encoding: "utf8", maxBuffer: 50 * 1024 * 1024 });

  if (mode === "--commit") {
    // a "hash" starting with "-" would be read by git as an option
    if (!value || value.startsWith("-")) throw new Error("--commit needs a commit hash");
    // --format= drops the commit message, so only the diff is left
    return git(["show", "--format=", "--no-color", value]);
  }
  if (mode === "--working") return git(["diff", "--no-color", "HEAD"]);
  if (mode === "-") return readFileSync(0, "utf8"); // 0 = stdin
  if (mode) return readFileSync(mode, "utf8");
  throw new Error("usage: secret-finder <diff-file> | - | --commit <hash> | --working");
}

// a parse diff
// diff text -> added (+) lines, each with its file and its line number in the new file
export function parseDiff(diff: string): AddedLine[] {
  const added: AddedLine[] = [];
  let file = ""; // "" = not inside a text file we can scan
  let line = 0; // line number in the new file

  for (const raw of diff.split(/\r?\n/)) {
    if (raw.startsWith("diff --git")) {
      // a new file starts; wait for its "+++" line (binary files never get one)
      file = "";
    } else if (raw.startsWith("+++ ")) {
      // "+++ b/src/app.ts" -> "src/app.ts"; "+++ /dev/null" = file deleted, skip it
      const path = raw.slice(4).split("\t")[0].trim();
      file = path === "/dev/null" ? "" : path.replace(/^b\//, "");
    } else if (raw.startsWith("@@")) {
      // "@@ -10,3 +12,4 @@" -> the next line is line 12 of the new file
      const m = raw.match(/\+(\d+)/);
      line = m ? Number(m[1]) : 0;
    } else if (!file) {
      continue;
    } else if (raw.startsWith("+")) {
      added.push({ file, line, text: raw.slice(1) });
      line++;
    } else if (raw.startsWith(" ")) {
      line++; // context line: exists in the new file, not scanned
    }
    // "-" lines are not in the new file: not scanned, not counted
  }
  return added;
}

// run every rule on every added line
// the secret is masked: at most 4 characters (half, for short ones) + "****"
export function scan(lines: AddedLine[]): Finding[] {
  const findings: Finding[] = [];
  for (const { file, line, text } of lines) {
    for (const { reason, pattern } of RULES) {
      const m = text.match(pattern);
      if (!m) continue;
      const value = m[1] ?? m[0];
      const shown = value.slice(0, Math.min(4, Math.floor(value.length / 2)));
      findings.push({ file, line, reason, secret: shown + "****" });
    }
  }
  return findings;
}

// print "file:line  reason  masked", exit 1 if anything found
// exit codes: 0 = clean, 1 = secrets found, 2 = error (bad args, missing file, git failed)
function main() {
  let diff: string;
  try {
    diff = getDiff(process.argv.slice(2));
  } catch (e) {
    // first line only: git has already printed its own error to stderr
    console.error(`error: ${(e as Error).message.split("\n")[0]}`);
    process.exitCode = 2;
    return;
  }

  const findings = scan(parseDiff(diff));
  for (const f of findings) console.log(`${f.file}:${f.line}  ${f.reason}  ${f.secret}`);
  // summary on stderr, so stdout holds only the findings
  console.error(findings.length ? `${findings.length} finding(s)` : "no secrets found");
  // exitCode, not process.exit(): lets piped output finish writing
  process.exitCode = findings.length ? 1 : 0;
}
// run only as a CLI, not when the test file imports this one
if (import.meta.main) main();