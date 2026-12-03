# Decisions

## 1. Inputs
The three inputs (diff file, a commit, my current changes) all give the
same kind of text in the end, a git diff.
So I turn each one into a diff
first and only write one parser. Less code, less to test.
Downside: new files git doesn't track yet not show up.

## 2. Which lines

Only the added lines. Thats what this change brings in. If a secret is on
a removed line it is  already in the history, which is a different problem.

## 3. What counts as a secret

Thought about three ways: lots of patterns like gitleaks has, looking for
random looking strings, or a few known key formats plus one rule for names
like password or token.
Went with the last one. AWS keys, GitHub tokens and private keys have a
clear shape so they are  easy to catch. The name rule catches passwords and
keys I dont know the format of. Random string checks give too many false
alarms for 30 min.

## 4. Output

File, line and why it was flagged. I only show the first few characters of
the secret so the tool doesn't leak it again in a terminal or CI log.
If it finds anything it exits with 1, so later it could block a commit.

## 5. Language
Typescript

## Left out for now
- skipping placeholders like changeme, so some false alarms
- random string checks
- checking if a key still works
- old commits and other branches
- untracked files

## Who did what

## Bugs I fixed
```
