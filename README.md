# Secret Finder

A small command-line tool that looks for passwords and keys in a git change,
before they are committed or pushed.

How I worked is in [DEVELOPMENT.md](DEVELOPMENT.md), the choices and their
reasons in [DECISIONS.md](DECISIONS.md), and the AI prompts in
[AI_LOG.md](AI_LOG.md).

## What it does

It reads a change as a git diff, looks only at the lines the change adds, and
reports each likely secret with its file, its line and a short reason. The
secret itself is masked in the output.

```
diff file / stdin ─┐
git show <hash>   ─┼─▶ diff text ─▶ parseDiff ─▶ added lines ─▶ scan ─▶ findings
git diff HEAD     ─┘                (file + line)                (rules)
```

## Requirements

Node.js 24 or newer. It runs the TypeScript file directly, so there is nothing
to install to run it. `npm install` only adds `@types/node`, for the editor.

## How to run

| Input | Command |
|---|---|
| A diff file | `node secret-finder.ts examples/leaky.diff` |
| A diff from stdin | `git diff \| node secret-finder.ts -` |
| A commit | `node secret-finder.ts --commit <hash>` |
| My current changes | `node secret-finder.ts --working` (staged + unstaged, `git diff HEAD`) |

Run the tests:

```
npm test
```

## Example output

```
$ node secret-finder.ts examples/leaky.diff
config.ts:2  AWS access key  AKIA****
.env:2  Hardcoded secret in a variable  hunt****
2 finding(s)
```

Findings go to stdout and the count goes to stderr, so the output can be piped.

| Exit code | Meaning |
|---|---|
| 0 | nothing found |
| 1 | secrets found, so it can block a commit or fail a CI job |
| 2 | error: bad arguments, missing file, or git failed |

## What it looks for

| Reason | Matches |
|---|---|
| AWS access key | `AKIA` followed by 16 letters or digits |
| GitHub token | `ghp_`, `gho_`, `ghu_`, `ghs_`, `ghr_` + 36 characters, or `github_pat_...` |
| Private key | `-----BEGIN ... PRIVATE KEY-----` |
| Hardcoded secret in a variable | a name containing `password`, `secret`, `token` or `api_key`, set to a **quoted** value |

## Tests

| Test | Checks |
|---|---|
| finds the AWS key and the password | right file, line, reason and mask on [examples/leaky.diff](examples/leaky.diff) |
| ignores removed (-) lines | a removed password is not scanned, and the line after it keeps the right number |
| a clean diff gives no findings | no false alarm on normal code |
| KNOWN LIMIT: unquoted .env password | fails on purpose, marked `todo` so `npm test` still passes |

## Where it fails

Missed secrets:
- It misses a key in an unknown format when the name gives nothing away,
  such as `x = "9f8a..."`.
- It misses unquoted values, such as `DB_PASSWORD=hunter2` in a `.env` file
  or Go's `token := "..."`. The failing `todo` test shows this.
- It misses secrets that are split across lines, joined from pieces or
  encoded (base64).
- It skips files git does not track yet, because `git diff HEAD` does not
  show them. `git add` them first.
- It skips binary files.
- It does not scan merge commits correctly: `git show` gives a combined diff
  in a different format.
- It scans one change, not the history or other branches, so a secret
  committed earlier is not found.
- A secret that the change only removes is not reported, although it is
  already in the history.

False alarms and rough edges:
- It reports placeholder values such as `password = "changeme"`.
- `token = "ghp_..."` is reported twice, by the GitHub rule and by the name
  rule.
- File names with non-ASCII letters are shown the way git quotes them, such as
  `"b/caf\303\251.ts"` for `café.ts`.

## What I would add next

- Skip placeholders and environment lookups to cut false alarms.
- An entropy check for random-looking strings, with an allow-list.
- Run it as a pre-commit hook (`git diff --cached`).
- Rules in a config file, so a team can add its own.

## In production

I would use an established tool such as Gitleaks or TruffleHog. This one
shows the core idea: read the diff, match rules, report clearly.
