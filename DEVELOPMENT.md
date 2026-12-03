# Development

## How I work with the AI
I decide and write the skeleton. Claude gives options and fills in one
function at a time. I review, run the tests and fix bugs.

## Rules for the AI
- TypeScript, Node 24, no packages
- only change what I ask for
- don't change a test to make it pass
- call git with execFileSync and an argument list
- run node --test after each change

## 1. Plan (5 mins)
All three inputs end up as one diff. So the job is: read the diff, then
scan the added lines.

## 2. Decide (5 mins)
Ask for options, pick one, write it in DECISIONS.md.

## 3. Build (8 to 10 mins)
- I write the skeleton and examples/leaky.diff
- Claude fills in parseDiff and scan, plus 3 tests
- Claude fills in getDiff and main

## 4. Review (3 min)
Read every change. Check the +++ line, the line numbers after a removed
line, and how git is called. Any bug goes in DECISIONS.md.

## 5. Submit (6 to 8 mins)
README, DECISIONS.md, AI_LOG.md, a screenshot if there's time. Push and
send the link.