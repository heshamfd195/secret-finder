# Task

## The brief
Secret Finder. Developers sometimes commit passwords or keys by mistake. Build a CLI tool that finds them in a change.

## Input
- A git diff, from a file or from stdin
- A commit hash
- The current changes in the working directory

All three become one diff text, so a single parser handles every case:

| Input | Diff text comes from |
|---|---|
| Diff file / stdin | read as is |
| Commit hash | `git show <hash>` |
| Working directory | `git diff HEAD` |

Only added (`+`) lines are scanned. Line numbers are in the new file: they start from the `@@ +N @@` hunk header and skip `-` lines.

## Rules (what counts as a secret)
| Rule | Looks like |
|---|---|
| AWS access key | `AKIA` + 16 uppercase letters/digits |
| GitHub token | `ghp_…`, `gho_…`, `github_pat_…` |
| Private key | `-----BEGIN … PRIVATE KEY-----` |
| Keyword | `password` / `secret` / `token` / `api_key` `=` or `:` a value |

## Output
A list of findings. Each one gives the file, the line, and a short reason.

```
file:line  reason  AKIA****
```
The secret is masked: its first 4 characters, then `****`. Exit code 1 if anything is found, 0 if clean.

## Language
TypeScript, run directly by Node 24 (built-in type stripping). Tests use `node:test`. Nothing to install at run time.

## Must have
- Built from scratch. CLI only. Any language, tools or AI.
- A short README: how to run it, and where it fails
- 2-3 tests
- The AI prompts or logs, if AI was used
- Be ready to explain the work later

## Time
About 30 minutes.
