# Lab 18 — sample results

Runs on a laptop (macOS, Python 3.14.7; the default run was repeated with Python 3.9.6 and the output
was byte-for-byte identical). Nothing in the lab is random: the hashed n-gram vectors use `crc32`, not
Python's per-process salted `hash()`, and every ranking breaks ties by snippet id. The same command
prints the same numbers on any machine. All blocks below are copied from real runs in
`labs/local/lab-18-keyword-vector-and-hybrid-retrieval/`.

## Step 1 — Read BM25's arithmetic

```text
$ python3 lab18_compare.py --explain q01
BM25 breakdown for 'customer order shows TRK-4014 on the parcel delivery' (k1=1.2, b=0.75, avgdl=18.4)
idf: 4014=3.029, customer=0.572, delivery=1.294, order=1.183, parcel=1.294, shows=1.930, trk=2.518
  s07 (len 20) total 6.498  [4014: tf=1 -> 2.924, order: tf=1 -> 1.142, trk: tf=1 -> 2.431]  Tracking error TRK-4014
  s30 (len 15) total 4.422  [customer: tf=1 -> 0.619, order: tf=2 -> 1.715, shows: tf=1 -> 2.088]  Address validation error ADDR-221
  s15 (len 19) total 4.207  [delivery: tf=1 -> 1.277, order: tf=1 -> 1.167, parcel: tf=2 -> 1.763]  Changing the delivery address
```

Answers:

1. `4014` occurs in 1 of 30 snippets, so `idf = ln(1 + (30 − 1 + 0.5) / (1 + 0.5)) = ln(20.67) ≈ 3.029`.
   `customer` occurs in 17 snippets: `ln(1 + 13.5 / 17.5) ≈ 0.572`. The rare code is worth five times
   the common word.
2. s07 has 20 tokens against an average of 18.4, so the length factor is
   `1.2 × (1 − 0.75 + 0.75 × 20 / 18.4) ≈ 1.278` and the `4014` term scores
   `3.029 × 1 × 2.2 / (1 + 1.278) ≈ 2.92`, a little under its idf because s07 is slightly longer than
   average.
3. s30 scores 4.42 without containing the code: `order` appears twice (saturation: the two mentions are
   worth 1.715, not twice 1.183) and `shows` is rare. BM25 still puts s07 first by a wide margin.

```text
$ python3 lab18_compare.py --explain q12
BM25 breakdown for 'kestral freigt missed delivery slott' (k1=1.2, b=0.75, avgdl=18.4)
idf: delivery=1.294, freigt=0.000, kestral=0.000, missed=0.000, slott=0.000
  s03 (len 25) total 1.888  [delivery: tf=3 -> 1.888]  Harbourline Couriers service terms
  s29 (len 12) total 1.509  [delivery: tf=1 -> 1.509]  Faulty item within 30 days
  s20 (len 16) total 1.367  [delivery: tf=1 -> 1.367]  Loyalty points
```

Four of the five query terms are not in the index at all (idf printed as 0), so BM25 ranks on
`delivery` alone. `missed` is absent too: the snippet says "misses". s01 is eighth.

## Step 2 — Look at one query through three retrievers

```text
$ python3 lab18_compare.py --query "customer order shows TRK-4014 on the parcel delivery"
Query: 'customer order shows TRK-4014 on the parcel delivery'
tokens: ['customer', 'order', 'shows', 'trk', '4014', 'parcel', 'delivery']

bm25
  1. s07   6.4978  Tracking error TRK-4014
  2. s30   4.4216  Address validation error ADDR-221
  3. s15   4.2070  Changing the delivery address
  4. s18   4.1050  Missing parcel claims
  5. s06   4.0586  Tracking error TRK-4041

vector
  1. s18   0.2498  Missing parcel claims
  2. s02   0.2324  Lumen Post service terms
  3. s15   0.2242  Changing the delivery address
  4. s07   0.2219  Tracking error TRK-4014
  5. s04   0.2143  Swiftmoor Parcel service terms

hybrid
  1. s07   0.0320  Tracking error TRK-4014
  2. s18   0.0320  Missing parcel claims
  3. s15   0.0317  Changing the delivery address
  4. s30   0.0308  Address validation error ADDR-221
  5. s02   0.0300  Lumen Post service terms
```

```text
$ python3 lab18_compare.py --query "carrier for an OX number"
Query: 'carrier for an OX number'
tokens: ['carrier', 'ox', 'number']

bm25
  1. s06   4.8463  Tracking error TRK-4041
  2. s15   3.0117  Changing the delivery address
  3. s05   2.8630  Orbix Express service terms
  4. s17   2.5986  Split shipments
  5. s07   2.5903  Tracking error TRK-4014

vector
  1. s06   0.3297  Tracking error TRK-4041
  2. s15   0.2427  Changing the delivery address
  3. s07   0.2033  Tracking error TRK-4014
  4. s18   0.1971  Missing parcel claims
  5. s17   0.1953  Split shipments

hybrid
  1. s06   0.0328  Tracking error TRK-4041
  2. s15   0.0323  Changing the delivery address
  3. s07   0.0313  Tracking error TRK-4014
  4. s05   0.0310  Orbix Express service terms
  5. s17   0.0310  Split shipments
```

Answers:

1. In the vector stand-in the code `4014` is 7 of the query's many character n-grams; the words
   `customer`, `order`, `parcel`, and `delivery` contribute far more, so snippets about parcels and
   delivery outrank s07. BM25 gives the rare token a large idf no matter how many common words surround
   it. That is the mechanism behind "keyword search wins on codes".
2. s07 and s18 tie exactly in the hybrid list: s07 is first in BM25 and fourth in the vector list, s18
   the reverse, and both get `1/61 + 1/64 = 0.03202`. The tie is broken by snippet id. Exact ties are
   common in RRF with two lists; production systems break them with a reranker or a secondary key.
3. For the OX query, s05 is third for BM25 and sixth for the vector stand-in (outside its top 5).
   Fused: `1/63 + 1/66 = 0.03102`, which edges out s17 (`1/64 + 1/65 = 0.03101`) for fourth place. The
   hybrid list keeps the snippet the vector list dropped.

```text
$ python3 lab18_compare.py --query "cancelling orders after packing"
Query: 'cancelling orders after packing'
tokens: ['cancelling', 'orders', 'packing']

bm25
  1. s19   2.3042  Click and collect
  2. s17   2.2513  Split shipments
  3. s03   1.9021  Harbourline Couriers service terms

vector
  1. s16   0.3234  Order cancellation
  2. s17   0.1855  Split shipments
  3. s12   0.1748  Digital gift card GC-0050
  4. s06   0.1604  Tracking error TRK-4041
  5. s18   0.1556  Missing parcel claims

hybrid
  1. s17   0.0323  Split shipments
  2. s03   0.0302  Harbourline Couriers service terms
  3. s19   0.0301  Click and collect
  4. s16   0.0164  Order cancellation
  5. s12   0.0159  Digital gift card GC-0050
```

Without stemming, BM25 sees `cancelling` ≠ `cancelled` ≠ `cancellation` and `packing` ≠ `Packed`; only
`orders` matches, in three wrong snippets. The vector stand-in shares n-grams such as `canc`, `ance`,
and `pack` and ranks s16 first. RRF then demotes s16 to fourth, because it appears in only one list
(`1/61 = 0.0164`) while s17 appears in both. Recall@5 survives; the rank does not.

```text
$ python3 lab18_compare.py --query "it came smashed to pieces"
Query: 'it came smashed to pieces'
tokens: ['came', 'smashed', 'pieces']

bm25
  (no results)

vector
  1. s03   0.0717  Harbourline Couriers service terms
  2. s02   0.0643  Lumen Post service terms
  3. s27   0.0392  Large-item returns
  4. s19   0.0358  Click and collect
  5. s14   0.0339  Damaged items
```

(The hybrid block, identical in order to the vector block, is trimmed.) s14 "Damaged items" is fifth by
accident: inspecting the hashed buckets shows that the query and s14 share only the word endings `me>`,
`ed>`, and `es>` and one **hash collision** (the n-gram `pie` from "pieces" and `hout` from "without"
land in the same bucket). No meaning is involved: "smashed" and "broken" have cosine 0 in this
stand-in.

## Step 3 — The full comparison

```text
$ python3 lab18_compare.py
Lab 18: 30 snippets, 20 labelled queries; BM25 k1=1.2 b=0.75; RRF k=60 over each method's top 20

recall@5 by query type
type          n     bm25   vector   hybrid
exact         7     1.00     0.86     1.00
paraphrase    4     0.25     1.00     1.00
typo          5     0.50     1.00     1.00
synonym       4     0.00     0.25     0.25
all          20     0.53     0.80     0.85

MRR@10 by query type
type          n     bm25   vector   hybrid
exact         7     0.90     0.61     0.75
paraphrase    4     0.12     0.83     0.46
typo          5     0.65     0.90     0.72
synonym       4     0.00     0.05     0.05
all          20     0.51     0.61     0.54

Per query: rank of the first relevant snippet in the top 10 (- = not found)
id   type            bm25  vector  hybrid  query
q01  exact              1       4       1  customer order shows TRK-4014 on the parcel delivery
q02  exact              1       2       2  customer card declined with PAY-3DS-05 at checkout
q03  exact              1       3       2  order return refused with RTN-E71
q04  exact              1       1       1  ADDR-221 on the order
q05  exact              1       1       1  Swiftmoor Parcel locker
q06  exact              3       6       4  carrier for an OX number
q07  exact              1       1       1  GC-0050 refund to card
q08  paraphrase         -       3       3  how long refunds take to appear for customers
q09  paraphrase         -       1       4  cancelling orders after packing
q10  paraphrase         -       1       4  redirecting parcels after handover
q11  paraphrase         2       1       1  point deductions for returned purchases
q12  typo               8       1       3  kestral freigt missed delivery slott
q13  typo               1       1       1  lumen pst letterbox parcle not found
q14  typo               1       1       1  promo cdoe alredy redeemed
q15  typo               1       1       1  electronics waranty after retrun window
q16  typo               7       2       4  refnd timline for retruned item
q17  synonym            -       -       -  compensating customers for delayed deliveries
q18  synonym            -       5       5  it came smashed to pieces
q19  synonym            -       -       -  reimburse a present voucher
q20  synonym            -       -       -  shopper cannot log in, too many wrong attempts

Where each single method wins (relevant snippet ranked strictly higher):
  bm25 over vector:  q01 q02 q03 q06
  vector over bm25:  q08 q09 q10 q11 q12 q16 q18
  missed by all three in the top 5: q17 q19 q20
```

Answers:

1. **BM25 wins on exact codes and identifiers**: first place in 6 of 7 exact queries (MRR 0.90 against
   0.61), and the only method with q06's answer in its top 5 on its own.
2. **The vector stand-in wins on word forms and typos**: recall@5 of 1.00 on both groups against 0.25
   and 0.50 for BM25, because character n-grams overlap between `refund` and `refnd` or `packing` and
   `Packed`.
3. **Neither wins on true synonyms.** Three of four synonym queries are missed by all three methods,
   and the one hit (q18) is accidental. A real embedding model is the tool expected to help here; this
   stand-in captures spelling, not meaning, and the lab says so.
4. **Hybrid has the best recall@5 (0.85)**: it keeps every exact answer BM25 found and every typo and
   paraphrase answer the vector stand-in found, and it rescues q06. Its **MRR (0.54) is below the vector
   stand-in's (0.61)**: a snippet found by only one retriever is demoted below snippets found weakly by
   both (q09, q10, q12, q16). Fusion is a recall tool; ordering the final few is the reranker's job,
   which is why production pipelines put a cross-encoder after fusion.

## Step 4 — Change the knobs

```text
$ python3 lab18_compare.py --b 0
Lab 18: 30 snippets, 20 labelled queries; BM25 k1=1.2 b=0.0; RRF k=60 over each method's top 20

recall@5 by query type
type          n     bm25   vector   hybrid
exact         7     1.00     0.86     1.00
paraphrase    4     0.25     1.00     1.00
typo          5     0.90     1.00     1.00
synonym       4     0.00     0.25     0.25
all          20     0.62     0.80     0.85

MRR@10 by query type
type          n     bm25   vector   hybrid
exact         7     0.90     0.61     0.68
paraphrase    4     0.12     0.83     0.46
typo          5     0.77     0.90     0.90
synonym       4     0.00     0.05     0.05
all          20     0.53     0.61     0.56
```

```text
$ python3 lab18_compare.py --explain q16 --b 0
BM25 breakdown for 'refnd timline for retruned item' (k1=1.2, b=0.0, avgdl=18.4)
idf: item=1.419, refnd=0.000, retruned=0.000, timline=0.000
  s14 (len 19) total 2.230  [item: tf=3 -> 2.230]  Damaged items
  s11 (len 18) total 1.419  [item: tf=1 -> 1.419]  Returns error RTN-E71
  s13 (len 26) total 1.419  [item: tf=1 -> 1.419]  Refund timelines
```

The BM25 typo recall jump from 0.50 to 0.90 is **not** evidence that `b = 0` is better. With length
normalization off, every snippet that mentions `item` once scores exactly 1.419, and the tie is broken
by snippet id; s13 (the answer to q16) and s01 (q12) happen to sort early. On a different corpus the
same setting would lose. This is a reminder to look at per-query results before trusting a metric.

Other settings, overall line only (`all` row of recall@5, then MRR@10; columns bm25, vector, hybrid):

| Setting | recall@5 | MRR@10 | What changed |
|---|---|---|---|
| default (`k1=1.2 b=0.75`, RRF `k=60`, window 20) | 0.53 / 0.80 / 0.85 | 0.51 / 0.61 / 0.54 | — |
| `--k1 3` | 0.53 / 0.80 / 0.85 | 0.47 / 0.61 / 0.54 | Weaker saturation: for q03, s10 (RTN-E17), which says `return` twice, now beats the RTN-E71 answer; q06's answer slips from third to fifth. BM25 exact MRR falls from 0.90 to 0.81 |
| `--b 1` | 0.53 / 0.80 / 0.85 | 0.51 / 0.61 / 0.54 | No visible change on these short snippets of similar length |
| `--window 5` | 0.53 / 0.80 / 0.85 | 0.51 / 0.61 / 0.55 | Fewer candidates per list: q09's answer rises from fourth to second, q06's falls from fourth to fifth |
| `--rrf-k 1` | 0.53 / 0.80 / 0.85 | 0.51 / 0.61 / 0.56 | A small `k` rewards first places more: q09, q10, and q12 each move up one place |

Recall@5 is stable across every setting: on this corpus the choice of fusion parameters matters far
less than the choice of retrievers.

## Smoke test

```text
$ python3 -m unittest tests.examples.test_lab18 -v
test_bm25_saturates_term_frequency_and_normalizes_length (tests.examples.test_lab18.Lab18Tests.test_bm25_saturates_term_frequency_and_normalizes_length) ... ok
test_bm25_wins_on_exact_code_queries (tests.examples.test_lab18.Lab18Tests.test_bm25_wins_on_exact_code_queries) ... ok
test_cli_report (tests.examples.test_lab18.Lab18Tests.test_cli_report) ... ok
test_dataset_is_consistent (tests.examples.test_lab18.Lab18Tests.test_dataset_is_consistent) ... ok
test_hybrid_recall_at_5_is_at_least_each_single_method (tests.examples.test_lab18.Lab18Tests.test_hybrid_recall_at_5_is_at_least_each_single_method) ... ok
test_metrics_match_the_topic_page_example (tests.examples.test_lab18.Lab18Tests.test_metrics_match_the_topic_page_example) ... ok
test_rrf_uses_ranks_not_scores (tests.examples.test_lab18.Lab18Tests.test_rrf_uses_ranks_not_scores) ... ok
test_sources_compile (tests.examples.test_lab18.Lab18Tests.test_sources_compile) ... ok
test_vector_stand_in_helps_typos_not_synonyms (tests.examples.test_lab18.Lab18Tests.test_vector_stand_in_helps_typos_not_synonyms) ... ok
test_vector_stand_in_wins_on_typos (tests.examples.test_lab18.Lab18Tests.test_vector_stand_in_wins_on_typos) ... ok

----------------------------------------------------------------------
Ran 10 tests in 0.037s

OK
```
