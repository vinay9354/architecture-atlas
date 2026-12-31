# Lab 26 — expected results

Output of `python3 cutover.py <scenario>` in `labs/local/lab-26-partition-cutover/`, run with Python 3.14. The script uses no
random numbers and no clock, so every run prints the same text. The depot and its receipts are invented.

## Step 1: `safe`

```text
A R1: saved
A R2: saved
snapshot at 2; A still owns writes
A R3: saved
A R4: saved
fence A at 4; B has applied through 3
redeliver position 3: already applied
A R5: refresh route
B R5: saved
B R4: already saved
audit B (writer): R1 R2 R3 R4 R5
missing: none
duplicates: none
unexpected: none
```

- **`redeliver position 3: already applied`**: B compares the position with its own and skips a change it already has.
- **`A R5: refresh route`**: A is closed. It refuses the write and does not confirm it, so the client asks for the new address.
- **`B R5: saved`**: the same client, now at the right machine.
- **`B R4: already saved`**: a client repeats a receipt whose answer got lost. B knows R4 from A. If B treated it as new, the
  audit would report R4 as a duplicate.

## Step 2: `early`

```text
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

Nobody gets an error message. A confirmed R4, and B does not know that it should have it. B alone looks healthy. Only a
comparison with A's contents at its final position, or with the confirmations of the clients, finds the loss.

## Step 3: `repeat`

```text
A R1: saved
A R2: saved
snapshot at 2; A still owns writes
A R3: saved
A R4: saved
fence A at 4; B has applied through 3
promotion blocked: contents differ at the same position
audit B (not promoted): R1 R2 R3 R3 R4
missing: none
duplicates: R3
unexpected: none
```

Both machines are at position 4, so the check of the position passes. The next check in `promote()` compares the receipts:
`if old.receipts != new.receipts`. In this run, the number of receipts would have shown the problem too (5 and 4). If R3 had
replaced R2, both would have 4, and only the contents would differ.

## Step 4: `rollback`

```text
A R1: saved
A R2: saved
snapshot at 2; A still owns writes
A R3: saved
A R4: saved
fence A at 4; B has applied through 3
redeliver position 3: already applied
A R5: refresh route
B R5: saved
B R4: already saved
restored A without reverse catch-up
audit A (writer): R1 R2 R3 R4
missing: R5
duplicates: none
unexpected: none
```

A stopped at position 4. R5 exists only on B, and its client was told "saved". Changing the route back hides it.

## Step 5: `reverse`

```text
A R1: saved
A R2: saved
snapshot at 2; A still owns writes
A R3: saved
A R4: saved
fence A at 4; B has applied through 3
redeliver position 3: already applied
A R5: refresh route
B R5: saved
B R4: already saved
reverse stream caught up; restored A
audit A (writer): R1 R2 R3 R4 R5
missing: none
duplicates: none
unexpected: none
```

Before A opened again, the script closed B, copied R5 to A, and let `promote()` compare position and contents. It is the same
move as before, in the other direction.

## Step 6: two receipts on the way back

With `send(new, "R6")` added, `reverse` stops with:

```text
ValueError: gap in the ordered stream
```

A is at position 4 and is offered position 6. Replace the single `old.apply(...)` line with:

```python
for position in range(old.position + 1, new.position + 1):
    old.apply(position, new.receipts[position - 1])
```

The run then ends with:

```text
reverse stream caught up; restored A
audit A (writer): R1 R2 R3 R4 R5 R6
missing: none
duplicates: none
unexpected: none
```
