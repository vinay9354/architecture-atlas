# Lab 19 — sample results

Runs on a laptop (macOS, Python 3.14.7; the default run was also produced, byte for byte, with Python
3.9.6) from `labs/local/lab-19-chunking-and-similarity/`. Every block below is copied from a real run
on 2026-12-04. Nothing in the lab is random: chunking, the CRC-32 hashing in the stand-in embedding,
and the ranking (ties broken by chunk order) are deterministic, so the same command prints the same
output on any machine. Each step's command prints the one-line corpus header first; it is shown once.

The embedding is a **local stand-in for an embedding model** (hashed character 3-gram TF-IDF): it
captures spelling overlap, not meaning. Words stand in for tokens.

## Step 1 — The corpus and its metadata

```text
$ head -9 corpus/refund-policy.md
---
doc_id: refund-policy
title: Refund policy
owner: support-policy-team
access: all-support
version: 3
effective_date: 2026-09-01
source: policy-library
---
```

Five fictional documents: four labelled `all-support`, `refund-exceptions` labelled `supervisors`,
and `warehouse-escalation` labelled `team-logistics` (748 words in total).

## Step 2 — Chunk boundaries as rulers

```text
$ python3 lab19_visualize.py --step ruler
corpus: 5 fictional AtlasMart documents, 748 words; size=40 overlap=5 max_words=60 (words stand in for tokens)

== ruler: H = heading starts, . = sentence ends, [====] = one chunk

-- refund-policy: 206 words, fixed-size 40: 6 chunks (1 column = 3 words)
  word     0         30        60        90        120       150       180
  headings H          H              H                       H          H
  sentence .       .  ..    .   .    ..    .           .    ..  . .     . .    .
  c0       [============]  <- cuts a sentence
  c1                    [============]
  c2                                 [============]  <- cuts a sentence
  c3                                               [============]
  c4                                                            [============]  <- cuts a sentence
  c5                                                                         [=]
     c0 ends at word 40, mid-sentence: ...Most items can | be returned for a refund within 30...
     c2 ends at word 120, mid-sentence: ...within 14 days of the delivery scan, | and the agent attaches the carrier damage...
     c4 ends at word 200, mid-sentence: ...never promise an exception; they open a | refund-exception request, which a supervisor reviews....

-- refund-policy: 206 words, fixed-size 40, overlap 5: 6 chunks (1 column = 3 words)
  word     0         30        60        90        120       150       180
  headings H          H              H                       H          H
  sentence .       .  ..    .   .    ..    .           .    ..  . .     . .    .
  c0       [============]  <- cuts a sentence
  c1                  [============]  <- cuts a sentence
  c2                              [============]  <- cuts a sentence
  c3                                          [============]  <- cuts a sentence
  c4                                                     [============]  <- cuts a sentence
  c5                                                                 [=========]
     c0 ends at word 40, mid-sentence: ...Most items can | be returned for a refund within 30...
     c1 ends at word 75, mid-sentence: ...has a shorter window because collection must | be booked with a carrier....
     c2 ends at word 110, mid-sentence: ...or faulty item can report it for | a full refund within 14 days of...
     c3 ends at word 145, mid-sentence: ...not need to send the item back | before the refund is approved....
     c4 ends at word 180, mid-sentence: ...when the original method has expired, and | the agent records the reason....

-- refund-policy: 206 words, heading-aware, max 60: 6 chunks (1 column = 3 words)
  word     0         30        60        90        120       150       180
  headings H          H              H                       H          H
  sentence .       .  ..    .   .    ..    .           .    ..  . .     . .    .
  c0       [==========]
  c1                  [==============]
  c2                                 [=================]
  c3                                                    [===]
  c4                                                         [==========]
  c5                                                                    [======]
```

```text
$ python3 lab19_visualize.py --step ruler --doc carrier-delays
== ruler: H = heading starts, . = sentence ends, [====] = one chunk

-- carrier-delays: 148 words, fixed-size 40: 4 chunks (1 column = 2 words)
  word     0         20        40        60        80        100       120       140
  headings H          H                     H                      H
  sentence   .       .  .          .       . .        .            . .       .      .
  c0       [==================]  <- cuts a sentence
  c1                           [==================]  <- cuts a sentence
  c2                                               [==================]  <- cuts a sentence
  c3                                                                   [============]
     c0 ends at word 40, mid-sentence: ...it has not arrived by the end | of the promised delivery window shown in...
     c1 ends at word 80, mid-sentence: ...a claim in the carrier portal with | the tracking number and the last scan....
     c2 ends at word 120, mid-sentence: ...Tell the | customer what the tracking history shows and...

-- carrier-delays: 148 words, fixed-size 40, overlap 5: 5 chunks (1 column = 2 words)
  word     0         20        40        60        80        100       120       140
  headings H          H                     H                      H
  sentence   .       .  .          .       . .        .            . .       .      .
  c0       [==================]  <- cuts a sentence
  c1                        [===================]  <- cuts a sentence
  c2                                          [==================]  <- cuts a sentence
  c3                                                           [===================]  <- cuts a sentence
  c4                                                                             [==]
     c0 ends at word 40, mid-sentence: ...it has not arrived by the end | of the promised delivery window shown in...
     c1 ends at word 75, mid-sentence: ...The agent opens a claim | in the carrier portal with the tracking...
     c2 ends at word 110, mid-sentence: ...follow-up reminder on the case instead of | promising a date....
     c3 ends at word 145, mid-sentence: ...refund only after the carrier confirms the | parcel is lost....

-- carrier-delays: 148 words, heading-aware, max 60: 4 chunks (1 column = 2 words)
  word     0         20        40        60        80        100       120       140
  headings H          H                     H                      H
  sentence   .       .  .          .       . .        .            . .       .      .
  c0       [=========]
  c1                  [====================]
  c2                                        [======================]
  c3                                                               [================]
```

Answers:

1. Fixed-size chunks of 40 words cut 3 of the refund policy's sentences; the cut at word 120 splits
   the damaged-item sentence after "delivery scan,", so the obligation to attach evidence lands in
   the next chunk. The overlapping chunker cuts 5 sentences: overlap moves the boundaries, it does
   not stop them falling inside sentences.
2. In the overlap ruler each bar starts 35 words after the previous one (stride = 40 − 5) and the
   last 5 words of one bar reappear at the start of the next.
3. Heading-aware chunks start exactly at the `H` marks and never run past the next one. The
   "Damaged or faulty items" section (70 words) is longer than the 60-word maximum, so it becomes two
   chunks split at a sentence boundary (c2 and c3): the heading stays glued to its first paragraph.

## Step 3 — Counts and the formula

```text
$ python3 lab19_visualize.py --step counts
== counts: chunks per document (cuts = chunks ending mid-sentence, crossing = chunks with a heading inside)

  document               words  access          fixed overlap heading   cuts f/o/h crossing f/o/h
  carrier-delays           148  all-support         4       5       4   3/4/0      3/3/0
  refund-exceptions        159  supervisors         4       5       4   3/2/0      3/3/0
  refund-policy            206  all-support         6       6       6   3/5/0      3/4/0
  returns-and-labels       147  all-support         4       5       4   3/4/0      3/4/0
  warehouse-escalation      88  team-logistics      3       3       3   2/2/0      2/2/0
  total                    748                     21      24      21

  formula check, per document: fixed = ceil(words / 40), overlap = 1 + ceil((words - 40) / 35)
  every document matches the formula: True
  stream estimate for overlap: 748 / 35 = 21.4 chunks; actual 24 (each document's last chunk is partial)
  every chunk carries its document's access label: True
```

Answers:

1. Fixed: `ceil(206 / 40) = 6` for the refund policy. Overlap: `1 + ceil((206 − 40) / 35) = 1 + 5 = 6`;
   for carrier-delays, `1 + ceil((148 − 40) / 35) = 1 + 4 = 5`.
2. The stream estimate (748 / 35 ≈ 21.4) undercounts the actual 24 because each of the five
   documents ends with a partial chunk. The same effect separates AtlasMart's 34,000 stream estimate
   from the 36,000 upper bound in Step 7.
3. Heading-aware chunking cut no sentence and crossed no heading in any document; both fixed-size
   chunkers crossed headings in every document.

## Step 4 — Similarity heatmap

```text
$ python3 lab19_visualize.py --step heatmap
== heatmap: cosine similarity of 21 heading-aware chunks (stand-in embedding: hashed character 3-gram TF-IDF)
   shades from 0.0 to 1.0: ' .:-=+*#%@' (each cell printed twice for width)

   0 carrier-delays / Late parcels and carrier claims         all-support
   1 carrier-delays / When a parcel counts as late            all-support
   2 carrier-delays / Opening a carrier claim                 all-support
   3 carrier-delays / What to tell the customer               all-support
   4 refund-exceptions / Refund exception procedure           supervisors
   5 refund-exceptions / When an exception is allowed         supervisors
   6 refund-exceptions / Fraud signals                        supervisors
   7 refund-exceptions / Recording the decision               supervisors
   8 refund-policy / Refund policy                            all-support
   9 refund-policy / Refund windows                           all-support
  10 refund-policy / Damaged or faulty items                  all-support
  11 refund-policy / Damaged or faulty items                  all-support
  12 refund-policy / Refund methods                           all-support
  13 refund-policy / Exceptions                               all-support
  14 returns-and-labels / Returns and return labels           all-support
  15 returns-and-labels / Creating a return label             all-support
  16 returns-and-labels / Drop-off and collection             all-support
  17 returns-and-labels / When the return arrives             all-support
  18 warehouse-escalation / Warehouse escalation runbook      team-logistics
  19 warehouse-escalation / Recognising a warehouse incident  team-logistics
  20 warehouse-escalation / Escalating                        team-logistics

      0         5         10        15        20
   0 |@@--::--..::..::....::......::..::::      |
   1 |--@@::::..::....::::::........::..::  ....|
   2 |::::@@............::::  ......::::..  ....|
   3 |--::..@@........::..::....  ....::..    ..|
   4 |........@@::..::::........==  ......    ..|
   5 |::::....::@@::----::::::..--........::....|
   6 |..........::@@::....::::--....::..::  ....|
   7 |::......::--::@@........::--........  ....|
   8 |..::..::::--....@@..::::::..::............|
   9 |..::::....::......@@--....::..::::::......|
  10 |::::::::..::::..::--@@::....::::..--  ....|
  11 |....  ....::::..::..::@@..  ........    ..|
  12 |............--::::......@@..  ......  ....|
  13 |......  ==--..--..::..  ..@@..  ....  ....|
  14 |::......  ......::..::..  ..@@--::::  ....|
  15 |..::::......::....::::....  --@@::--  ....|
  16 |::..::::..........::........::::@@....  ..|
  17 |::::........::....::--......::--..@@......|
  18 |          ::    ....            ....@@::::|
  19 |  ....    ............  ........  ..::@@--|
  20 |  ..................................::--@@|

  most similar pairs from different documents:
    0.46   4 refund-exceptions / Refund exception procedure  <->  13 refund-policy / Exceptions
    0.40   7 refund-exceptions / Recording the decision  <->  13 refund-policy / Exceptions
    0.34   5 refund-exceptions / When an exception is allowed  <->  13 refund-policy / Exceptions
```

Answers:

1. The diagonal is `@@` (each chunk is identical to itself). Blocks along the diagonal (rows 14-17,
   18-20) are slightly brighter than the rest: chunks of one document reuse its vocabulary.
2. The brightest cross-document pair (0.46) is the supervisors' exception procedure and the refund
   policy's "Exceptions" section, which share "refund", "outside", "windows", "exception", and
   "supervisor" (with plural and inflected forms, which character n-grams also match). A real embedding model would also link paraphrases; this stand-in only links
   spelling. At ingestion, a pair like this is a near-duplicate candidate to review.
3. Note the access labels: row 4 is `supervisors` and row 13 is `all-support`. Similar text with
   different labels must never be merged by deduplication, or the restriction is lost.

## Step 5 — The question

```text
$ python3 lab19_visualize.py --step question
== question: How many days does a customer have to report a damaged item for a refund?
   agent groups ['all-support']; chunks with other labels are removed before ranking
   answer sentence (38 words): A customer who receives a damaged or faulty item can report it for a full refund within 14 days of the delivery scan, and the agent attaches the carrier damage note or the customer's photo to the case.

-- fixed-size 40: 14 chunks searched, 7 filtered out by access label
   #1 0.418  refund-policy:v3:fixed:2         answer words 23/38
   #2 0.319  refund-policy:v3:fixed:3         answer words 15/38
   #3 0.272  refund-policy:v3:fixed:0         answer words  0/38
   top-1 text: Damaged or faulty items Agents first check the tracking history for a damage note from the carrier. A customer who receives a damaged or faulty item can report it for a full refund within 14 days of the delivery scan,
   answer intact in top-1: NO

-- fixed-size 40, overlap 5: 16 chunks searched, 8 filtered out by access label
   #1 0.477  refund-policy:v3:overlap:3       answer words 30/38
   #2 0.374  refund-policy:v3:overlap:2       answer words 13/38
   #3 0.283  refund-policy:v3:overlap:0       answer words  0/38
   top-1 text: item can report it for a full refund within 14 days of the delivery scan, and the agent attaches the carrier damage note or the customer's photo to the case. The customer does not need to send the item back
   answer intact in top-1: NO

-- heading-aware, max 60: 14 chunks searched, 7 filtered out by access label
   #1 0.444  refund-policy:v3:heading:2       answer words 38/38  INTACT
   #2 0.329  refund-policy:v3:heading:3       answer words  0/38
   #3 0.260  refund-policy:v3:heading:0       answer words  0/38
   top-1 text: Damaged or faulty items Agents first check the tracking history for a damage note from the carrier. A customer who receives a damaged or faulty item can report it for a full refund within 14 days of the delivery scan, and the agent attaches the carrier damage note or the customer's photo to the case.
   answer intact in top-1: yes
```

Answers:

1. Fixed-size: the best chunk holds 23 of the 38 answer words (it ends at "delivery scan,"), and the
   second-best holds the other 15. An extractive or generated answer from the top chunk alone gets
   "14 days" but misses that the agent must attach the damage note or photo.
2. Overlap 5: the best chunk holds 30 words but starts mid-sentence ("item can report it..."): 5
   words of overlap cannot protect a 38-word sentence.
3. Heading-aware: the top chunk holds the whole sentence plus the heading and the first sentence of
   the section, which is the context the answer needs.
4. Every strategy searched only `all-support` chunks: 7 or 8 supervisor and team-logistics chunks
   were removed before ranking, so they could not appear even at rank 3.

## Step 6 — Change the sizes

```text
$ python3 lab19_visualize.py --step question --size 60 --overlap 15
== question: How many days does a customer have to report a damaged item for a refund?
   agent groups ['all-support']; chunks with other labels are removed before ranking
   answer sentence (38 words): A customer who receives a damaged or faulty item can report it for a full refund within 14 days of the delivery scan, and the agent attaches the carrier damage note or the customer's photo to the case.

-- fixed-size 60: 10 chunks searched, 5 filtered out by access label
   #1 0.350  refund-policy:v3:fixed:1         answer words 23/38
   #2 0.272  refund-policy:v3:fixed:0         answer words  0/38
   #3 0.271  refund-policy:v3:fixed:2         answer words 15/38
   top-1 text: be refunded unless they arrive faulty. Large furniture has a shorter window because collection must be booked with a carrier. Damaged or faulty items Agents first check the tracking history for a damage note from the carrier. A customer who receives a damaged or faulty item can report it for a full refund within 14 days of the delivery scan,
   answer intact in top-1: NO

-- fixed-size 60, overlap 15: 11 chunks searched, 6 filtered out by access label
   #1 0.463  refund-policy:v3:overlap:2       answer words 38/38  INTACT
   #2 0.264  refund-policy:v3:overlap:0       answer words  0/38
   #3 0.264  refund-policy:v3:overlap:1       answer words  8/38
   top-1 text: for a damage note from the carrier. A customer who receives a damaged or faulty item can report it for a full refund within 14 days of the delivery scan, and the agent attaches the carrier damage note or the customer's photo to the case. The customer does not need to send the item back before the refund is approved.
   answer intact in top-1: yes

-- heading-aware, max 60: 14 chunks searched, 7 filtered out by access label
   #1 0.444  refund-policy:v3:heading:2       answer words 38/38  INTACT
   #2 0.329  refund-policy:v3:heading:3       answer words  0/38
   #3 0.260  refund-policy:v3:heading:0       answer words  0/38
   top-1 text: Damaged or faulty items Agents first check the tracking history for a damage note from the carrier. A customer who receives a damaged or faulty item can report it for a full refund within 14 days of the delivery scan, and the agent attaches the carrier damage note or the customer's photo to the case.
   answer intact in top-1: yes
```

```text
$ python3 lab19_visualize.py --step question --max-words 30
== question: How many days does a customer have to report a damaged item for a refund?
   agent groups ['all-support']; chunks with other labels are removed before ranking
   answer sentence (38 words): A customer who receives a damaged or faulty item can report it for a full refund within 14 days of the delivery scan, and the agent attaches the carrier damage note or the customer's photo to the case.

-- fixed-size 40: 14 chunks searched, 7 filtered out by access label
   #1 0.418  refund-policy:v3:fixed:2         answer words 23/38
   #2 0.319  refund-policy:v3:fixed:3         answer words 15/38
   #3 0.272  refund-policy:v3:fixed:0         answer words  0/38
   top-1 text: Damaged or faulty items Agents first check the tracking history for a damage note from the carrier. A customer who receives a damaged or faulty item can report it for a full refund within 14 days of the delivery scan,
   answer intact in top-1: NO

-- fixed-size 40, overlap 5: 16 chunks searched, 8 filtered out by access label
   #1 0.477  refund-policy:v3:overlap:3       answer words 30/38
   #2 0.374  refund-policy:v3:overlap:2       answer words 13/38
   #3 0.283  refund-policy:v3:overlap:0       answer words  0/38
   top-1 text: item can report it for a full refund within 14 days of the delivery scan, and the agent attaches the carrier damage note or the customer's photo to the case. The customer does not need to send the item back
   answer intact in top-1: NO

-- heading-aware, max 30: 25 chunks searched, 14 filtered out by access label
   #1 0.456  refund-policy:v3:heading:5       answer words 30/38
   #2 0.336  refund-policy:v3:heading:7       answer words  0/38
   #3 0.290  refund-policy:v3:heading:0       answer words  0/38
   top-1 text: A customer who receives a damaged or faulty item can report it for a full refund within 14 days of the delivery scan, and the agent attaches the carrier damage
   answer intact in top-1: NO
```

```text
$ python3 lab19_visualize.py --step counts --size 60 --overlap 15
== counts: chunks per document (cuts = chunks ending mid-sentence, crossing = chunks with a heading inside)

  document               words  access          fixed overlap heading   cuts f/o/h crossing f/o/h
  carrier-delays           148  all-support         3       3       4   2/2/0      2/3/0
  refund-exceptions        159  supervisors         3       4       4   2/3/0      3/3/0
  refund-policy            206  all-support         4       5       6   3/3/0      4/4/0
  returns-and-labels       147  all-support         3       3       4   2/2/0      2/3/0
  warehouse-escalation      88  team-logistics      2       2       3   1/1/0      1/2/0
  total                    748                     15      17      21

  formula check, per document: fixed = ceil(words / 60), overlap = 1 + ceil((words - 60) / 45)
  every document matches the formula: True
  stream estimate for overlap: 748 / 45 = 16.6 chunks; actual 17 (each document's last chunk is partial)
  every chunk carries its document's access label: True
```

Answers:

1. With 60/15 the overlapping chunker happens to place a whole window around the answer sentence,
   and the top-1 chunk is intact. That is luck: move the sentence a few words and it would be cut
   again. Fixed 60 without overlap still cuts it.
2. With a heading-aware maximum of 30 words, smaller than the 38-word answer sentence, the
   recursive splitter falls through to its last level (plain word windows) and cuts the sentence
   too. A structure-aware chunker is only as good as its maximum: keep it above your longest
   sentence, table row, or procedure step.
3. With 60-word windows the overlapping chunker makes 17 chunks instead of 24 and fixed-size 15
   instead of 21. The heading-aware count stays at 21 because `--size` and `--overlap` do not affect
   it; only `--max-words` does.

## Step 7 — A policy revision

```text
$ python3 lab19_visualize.py --step revision
== revision: refund-policy v3 (206 words, effective 2026-09-01) -> v4 (218 words, effective 2027-01-15)
   the edit: 30 days becomes 45 days, and one sentence is added, both in 'Refund windows'

  fixed-size 40                    old 6, new 6: unchanged 1, embed 5, delete 5
  fixed-size 40, overlap 5         old 6, new 7: unchanged 1, embed 6, delete 5
  heading-aware, max 60            old 6, new 6: unchanged 5, embed 1, delete 1

  v4 heading-aware chunks with the metadata copied from the source document:
    refund-policy:v4:heading:0     c8a3e47e8397  access=all-support version=4 effective=2027-01-15  'Refund policy'
    refund-policy:v4:heading:1     9f1c0c2da971  access=all-support version=4 effective=2027-01-15  'Refund windows'
    refund-policy:v4:heading:2     b50f306b4549  access=all-support version=4 effective=2027-01-15  'Damaged or faulty items'
    refund-policy:v4:heading:3     83532f680601  access=all-support version=4 effective=2027-01-15  'Damaged or faulty items'
    refund-policy:v4:heading:4     8f8f68a8e3c7  access=all-support version=4 effective=2027-01-15  'Refund methods'
    refund-policy:v4:heading:5     d42a89eaad2a  access=all-support version=4 effective=2027-01-15  'Exceptions'
```

```text
$ python3 lab19_visualize.py --step revision --size 60 --overlap 15
== revision: refund-policy v3 (206 words, effective 2026-09-01) -> v4 (218 words, effective 2027-01-15)
   the edit: 30 days becomes 45 days, and one sentence is added, both in 'Refund windows'

  fixed-size 60                    old 4, new 4: unchanged 0, embed 4, delete 4
  fixed-size 60, overlap 15        old 5, new 5: unchanged 0, embed 5, delete 5
  heading-aware, max 60            old 6, new 6: unchanged 5, embed 1, delete 1
```

(The second run's chunk listing is the same as the first and is omitted.)

Answers:

1. The edit adds 12 words inside "Refund windows". Fixed-size chunking keeps only the first chunk
   (it ends before the edit) and must embed 5 and delete 5; with 60/15 not even the first chunk
   survives. Heading-aware chunking re-embeds and deletes exactly one chunk, the edited section.
2. All v4 chunks carry `access=all-support version=4 effective=2027-01-15`, copied from the source
   document's metadata header, not from the text. Until the effective date the index should serve v3
   chunks; the switch and deletion order are on the topic page (Figure 4).

## Step 8 — The AtlasMart estimate

```text
$ python3 lab19_visualize.py --step estimate
== estimate: AtlasMart support corpus (assumptions from the topic page)
   source tokens      6,000 documents x 2,000 tokens = 12,000,000
   stride             400 - 50 overlap = 350 tokens
   stream estimate    12,000,000 / 350 = 34,286 chunks (about 34,000)
   one 2,000-token document: 1 + ceil((2,000 - 400) / 350) = 6 chunks, the last one only 250 tokens
   if every document were exactly 2,000 tokens: 36,000 chunks (an upper bound for this average)
   tokens to embed    34,286 x 400 = 13,714,286 (14.3% more than the source, the cost of overlap)
```

Answers: about 34,000 chunks from the stream estimate, 6 chunks for one 2,000-token document (the
last one 250 tokens), 36,000 as the upper bound if every document were exactly the average, and about
13.7 million tokens to embed per full pass, 14.3% more than the source because of the overlap.

## Smoke test

```text
$ python3 -m unittest tests.examples.test_lab19 -v      # from the repository root
test_access_labels_flow_into_every_chunk (tests.examples.test_lab19.Lab19Tests.test_access_labels_flow_into_every_chunk) ... ok
test_answer_intact_only_with_heading_aware_chunks (tests.examples.test_lab19.Lab19Tests.test_answer_intact_only_with_heading_aware_chunks) ... ok
test_atlasmart_estimate (tests.examples.test_lab19.Lab19Tests.test_atlasmart_estimate) ... ok
test_chunk_counts_follow_the_formula (tests.examples.test_lab19.Lab19Tests.test_chunk_counts_follow_the_formula) ... ok
test_cli_runs_every_step (tests.examples.test_lab19.Lab19Tests.test_cli_runs_every_step) ... ok
test_corpus_has_labelled_documents (tests.examples.test_lab19.Lab19Tests.test_corpus_has_labelled_documents) ... ok
test_fixed_chunks_partition_and_overlap_chunks_share_words (tests.examples.test_lab19.Lab19Tests.test_fixed_chunks_partition_and_overlap_chunks_share_words) ... ok
test_heading_aware_chunks_never_cross_a_heading (tests.examples.test_lab19.Lab19Tests.test_heading_aware_chunks_never_cross_a_heading) ... ok
test_revision_reembeds_less_with_heading_aware_chunks (tests.examples.test_lab19.Lab19Tests.test_revision_reembeds_less_with_heading_aware_chunks) ... ok
test_sources_compile (tests.examples.test_lab19.Lab19Tests.test_sources_compile) ... ok
test_stand_in_embedding (tests.examples.test_lab19.Lab19Tests.test_stand_in_embedding) ... ok

----------------------------------------------------------------------
Ran 11 tests in 0.039s

OK
```
