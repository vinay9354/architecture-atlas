---
title: "Lab 26: Move a live partition without losing a confirmed write"
description: "Move a small set of receipts from one simulated machine to another while writes arrive, break the handover in three ways, and find the missing or duplicate receipt."
sidebar_label: "Lab 26: Partition cutover"
level: advanced
minutes: 45-60
checked: 2026-12-31
---

**Cost:** Free, local only, Python standard library

## Goal and expected result

A depot records receipts for spare parts. You move them from machine A to machine B while new receipts arrive. The two
machines are Python objects in one small script, and there are only five receipts, so you can follow every one of them.

You run one safe move and four variations. After each run, an audit compares the receipts that clients got a "saved" for
with the receipts on the machine that is in charge. At the end you can say at which moment a confirmed write gets lost,
and why comparing the number of records does not find it.

## Concepts practiced

- Copying from a known position, catching up, closing the old writer and handing over
  ([Moving a partition while people are writing to it](../../learn/system-design/moving-a-live-partition.mdx)).
- Recognizing a change that arrives twice
  ([Idempotency and delivery guarantees](../../learn/distributed-systems/idempotency-and-delivery.mdx)).
- The point after which going back needs a second move.

## Prerequisites

- Knowledge: read the lesson on [moving a live partition](../../learn/system-design/moving-a-live-partition.mdx) first. You
  should be able to read a short Python class.
- Completed labs: none required. [Lab 08](./lab-08-sharding-and-consistent-hashing.md) shows which keys have to move.

## Tools and versions

| Tool | Version tested | Install |
|---|---|---|
| Python | 3.14 locally; 3.12 in CI | <https://www.python.org/downloads/> or your package manager |

No packages, no network and no database.

## Cost and account warnings

Free, and safe to run. The script keeps everything in memory and only prints text. The depot and its receipts are invented.

## Setup

1. Clone or download the repository and open `labs/local/lab-26-partition-cutover/`.
2. Read `cutover.py`, about 130 lines. Start with three functions: `Shard.apply()` takes over one change, `promote()`
   checks whether B may take charge, and `audit()` compares the result with what clients were told.

A `position` is the number of the last change that a machine contains. The script always starts the same way:

| Step | What happens |
|---|---|
| 1 | A saves R1 and R2 |
| 2 | B gets a copy that is valid for position 2 |
| 3 | A saves R3. B takes it over, so B is at position 3 |
| 4 | A saves R4, and then stops accepting writes. A's final position is 4 |

What happens next depends on the scenario you choose.

## Exercise

### Step 1: Follow the safe move

```bash
python3 cutover.py safe
```

Find these four lines in the output and explain each in one sentence:

1. `redeliver position 3: already applied`
2. `A R5: refresh route`
3. `B R5: saved`
4. `B R4: already saved`

The fourth is a client that never got the answer to its first attempt. What would the audit say if B treated it as new?

### Step 2: Switch one change too early

In the scenario `early`, B opens for writes while it is still at position 3. **Write down your prediction first:** which
receipt will be missing, and will anybody get an error message?

```bash
python3 cutover.py early
```

Now imagine that you see only B. It answers, it accepts R5, and its list has no gap that you would notice. Which
comparison finds the loss?

### Step 3: Take over a change twice

In the scenario `repeat`, B adds R3 again when it arrives a second time.

```bash
python3 cutover.py repeat
```

B is at position 4, exactly like A. Why does `promote()` refuse anyway? Find the line in the code. Then answer: which
check would be enough to find the double receipt here, and what would that check miss if R3 had **replaced** another
receipt?

### Step 4: Go back the quick way

In the scenario `rollback`, B has taken charge and confirmed R5. Then somebody points the clients back at A. Predict the
audit, then run it:

```bash
python3 cutover.py rollback
```

### Step 5: Go back properly

```bash
python3 cutover.py reverse
```

Compare the last lines with those of step 4. What did the script do before it opened A again?

### Step 6: Two receipts on the way back

The way back in the script copies exactly one receipt. Work on a copy of the file:

```bash
cp cutover.py my_cutover.py
```

In `simulate()`, find the line `if scenario in ("rollback", "reverse"):`. Directly below it, above `new.writable = False`,
add `send(new, "R6")` with the same indentation. Predict what `reverse` will do now, then run
`python3 my_cutover.py reverse`.

Repair the way back, so that it works for any number of new receipts.

## Expected output

Two of the five runs. There is no randomness, so yours should look the same.

```text
$ python3 cutover.py early
A R1: saved
A R2: saved
snapshot at 2; A still owns writes
A R3: saved
A R4: saved
fence A at 4; B has applied through 3
switched early
A R5: refresh route
B R5: saved
audit B (writer): R1 R2 R3 R5
missing: R4
duplicates: none
unexpected: none
```

```text
$ python3 cutover.py repeat
...
promotion blocked: contents differ at the same position
audit B (not promoted): R1 R2 R3 R3 R4
missing: none
duplicates: R3
unexpected: none
```

## Validation

- `safe` and `reverse` report no missing, duplicate or unexpected receipt.
- `early` misses R4, and `rollback` misses R5. In both cases a client had been told "saved".
- `repeat` never opens B for writes.
- Your repaired version of step 6 ends with six receipts on A.
- The automated test passes from the repository root:

```bash
python3 -m unittest tests.examples.test_lab26 -v
```

## Cleanup

Delete `my_cutover.py`. Nothing else was created, and nothing is still running.

## Troubleshooting

| Symptom | Likely cause | Fix |
|---|---|---|
| `error: the following arguments are required: scenario` | No scenario was given | Add one of `safe`, `early`, `repeat`, `rollback`, `reverse` |
| `ValueError: gap in the ordered stream` | In step 6 this is the expected result before your repair | Apply every missing position in order |
| `ValueError: fence the writer first` | Your change opened one machine before the other was closed | Set `writable = False` on the old one first |
| `IndentationError` | The new line is not aligned with the line below it | Use eight spaces |

## Stretch challenge

1. Add a scenario in which B dies after it was opened, but before it saved R5. Who may take over, and what do you have to
   know before you decide?
2. Give each receipt a number of parts. Let the receiver **add** the parts for each change. Now a repeated change damages
   the stock without leaving a second receipt. Which audit finds it?
3. Give the routing table a generation number. Let each write carry the number that its client knows, and let the machine
   refuse an old one. Compare this with the `writable` switch: what happens to a client that slept through the whole move?

## Solution and hints

<details>
<summary>Hint for step 3: what to compare</summary>

`promote()` compares the two lists, not only their length. Here the length would have been enough: five receipts instead
of four. If R3 had replaced R2, both machines would have four receipts, and only a comparison of the receipts themselves
finds that.

</details>

<details>
<summary>Hint for step 6: what goes wrong</summary>

A is at position 4, and B is at 6. The script offers A only the last change. `apply()` refuses it, because position 5 is
missing. That refusal is good news: without it, A would open without R5.

</details>

<details>
<summary>Full solution</summary>

For step 6, replace the line that starts with `old.apply(new.position,` with a loop over all missing positions:

```python
for position in range(old.position + 1, new.position + 1):
    old.apply(position, new.receipts[position - 1])
```

The full output of all runs, with comments, is in
[`labs/solutions/lab-26/expected-results.md`](https://github.com/vinay9354/architecture-atlas/blob/main/labs/solutions/lab-26/expected-results.md).

In short: a move is safe when the old owner is closed **first**, the new one contains everything up to the final position,
and somebody has compared the contents. The first write that only the new owner has ends the easy way back.

</details>

## Simplifications

- One thread runs everything, so the copy and its position always belong together. A real database needs a snapshot that
  is tied to a position in its log.
- Closing a machine takes no time here. In a real one, you wait for transactions that have already begun.
- The list and the position change together. In a real receiver, a crash between the two is possible, so both must be saved
  in one transaction.
- Nothing fails on its own: no lost message, no slow network, no crash.
- The script knows every confirmed receipt. In reality you compare the two databases, and clients can tell you about a
  confirmation only afterwards.

## References

| Source | Type | Checked |
|---|---|---|
| [Logical decoding concepts](https://www.postgresql.org/docs/current/logicaldecoding-explanation.html), PostgreSQL | Official documentation (a snapshot that fits a position, changes that are sent again) | 2026-12-31 |
| [SwitchTraffic](https://vitess.io/docs/archive/11.0/reference/vreplication/switchtraffic/), Vitess 11 | Official documentation of an older version (stop writes, wait for the final position, copy back) | 2026-12-31 |
