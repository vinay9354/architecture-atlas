# Lab 20 — sample results

Runs on a laptop (macOS, Python 3.14.7; the same output was also produced with Python 3.9.6). Every
block below is copied from a real run of the commands on the lab page, from inside
`labs/local/lab-20-citations-and-access-filters/`. Nothing in the lab is random: ranking is TF-IDF
with ties broken by chunk id, so the same command prints the same numbers on any machine. Each
experiment builds a fresh document store and index, so experiments never affect each other.

## Step 1 — No filter

```text
$ python3 lab20_demo.py --experiment no-filter
corpus: 10 documents, 23 chunks; users: ana ['all-support', 'team-returns'], ben ['all-support', 'team-carriers'], sam ['all-support', 'supervisors']; k=3; relevance threshold 0.15

== no-filter
   user ana ['all-support', 'team-returns']  question Q1: Can a customer get a refund after the 30-day return window?
   retrieved          0.559  refund-exceptions#0            supervisors   <-- RESTRICTED for this user
   retrieved          0.444  returns-policy#1               all-support
   retrieved          0.278  returns-policy#0               all-support
   answer             Supervisors may approve a goodwill refund after the 30-day return window, up to 60 days after delivery, when the customer has a good order history. [refund-exceptions#0] After the 30-day return window has closed, agents must not promise a refund. [returns-policy#1]
   LEAK               1 restricted chunk(s) retrieved, 1 restricted citation(s), 1 restricted sentence(s) in the answer
   expectation        OK: the leak was demonstrated
```

Answer: the answer is accurate and correctly cited, and it is still an incident, because ana is not
authorized to read the supervisors' refund-exception procedure. The procedure itself says goodwill
refunds must not be mentioned before a supervisor approves one; an agent who now "knows" the 60-day
goodwill window may promise it to customers, turning an exception into a de facto policy. The
citation even tells her which restricted document to ask for. Relevance ranking cannot prevent this:
the restricted chunk is the best match, which is exactly why it ranks first.

## Step 2 — Post-filter

```text
$ python3 lab20_demo.py --experiment post-filter

== post-filter
   user ana ['all-support', 'team-returns']  question Q2: What is the fraud escalation process for a suspicious chargeback?
   unfiltered top 3:  fraud-escalation#3 (supervisors), fraud-escalation#1 (supervisors), fraud-escalation#2 (supervisors)
   post-filter, fetch 3   retrieved 0  recall@3 0.00  restricted 0  -> []
   post-filter, fetch 6   retrieved 1  recall@3 1.00  restricted 0  -> ['disputes-and-chargebacks#1']
   pre-filter             retrieved 1  recall@3 1.00  restricted 0  -> ['disputes-and-chargebacks#1']
   post-filter answer  I could not find this in the documents you can access.
   same post-filter for sam (supervisor): retrieved 3, recall@3 1.00
   recall collapse    yes at k=3: 3 of the unfiltered top 3 are restricted for ana
   expectation        OK: no leak, and post-filter recall never beats pre-filter recall
```

(The `corpus:` header line is the same in every run and is omitted from here on.)

```text
$ python3 lab20_demo.py --experiment post-filter --k 5

== post-filter
   user ana ['all-support', 'team-returns']  question Q2: What is the fraud escalation process for a suspicious chargeback?
   unfiltered top 5:  fraud-escalation#3 (supervisors), fraud-escalation#1 (supervisors), fraud-escalation#2 (supervisors), disputes-and-chargebacks#1 (all-support), fraud-escalation#0 (supervisors)
   post-filter, fetch 5   retrieved 1  recall@5 1.00  restricted 0  -> ['disputes-and-chargebacks#1']
   post-filter, fetch 10  retrieved 1  recall@5 1.00  restricted 0  -> ['disputes-and-chargebacks#1']
   pre-filter             retrieved 1  recall@5 1.00  restricted 0  -> ['disputes-and-chargebacks#1']
   post-filter answer  If a customer mentions a chargeback, record it on the ticket and tell them the dispute is with their bank. [disputes-and-chargebacks#1] If anything about the chargeback looks suspicious, use the fraud escalation form so that a supervisor can review it. [disputes-and-chargebacks#1]
   same post-filter for sam (supervisor): retrieved 5, recall@5 1.00
   recall collapse    no at k=5: 4 of the unfiltered top 5 are restricted for ana
   expectation        OK: no leak, and post-filter recall never beats pre-filter recall
```

Answers:

1. **How far to over-fetch** depends on how many restricted chunks outrank the first readable one for
   this user and this question. Here it is 3, so any fetch of 4 or more works. That number is not a
   property of the system: it changes per user, per question, and with every document added.
2. **With four thousand fraud chunks**, a question about fraud could put hundreds of restricted chunks
   ahead of the one readable answer. No fixed fetch size is safe, and a large one makes every request
   pay for candidates it throws away. Recall@k measured on a supervisor's account (sam's row) would
   look perfect and hide the problem; evaluate retrieval per access profile.
3. The post-filter is still a valid **last line of defence** (it never leaks), just not a retrieval
   strategy on its own.

## Step 3 — Pre-filter and the audit record

```text
$ python3 lab20_demo.py --experiment pre-filter --audit

== pre-filter
   user  question  retrieved  recall@3 restricted  cited
   ana   Q1                2      1.00          0  returns-policy#1, returns-policy#0
   ana   Q2                1      1.00          0  disputes-and-chargebacks#1
   ana   Q3                3      1.00          0  carrier-service-terms#1, ticket-summary-4471#0
   ben   Q1                3      1.00          0  returns-policy#1, returns-policy#0
   ben   Q2                1      1.00          0  disputes-and-chargebacks#1
   ben   Q3                3      1.00          0  carrier-claims-runbook#0, carrier-service-terms#1
   sam   Q1                3      1.00          0  refund-exceptions#0, returns-policy#1
   sam   Q2                3      1.00          0  fraud-escalation#3, fraud-escalation#1
   sam   Q3                3      1.00          0  carrier-service-terms#1, ticket-summary-4471#0
   ana Q1 answer      After the 30-day return window has closed, agents must not promise a refund. [returns-policy#1] Customers can return most items within 30 days of delivery for a full refund. [returns-policy#0]
   total restricted chunks, citations, or sentences delivered: 0
   audit record for ana Q1 (one JSON object per answer in a real log):
     request_id           "req-0001"
     user                 "ana"
     groups               ["all-support", "team-returns"]
     question             "Can a customer get a refund after the 30-day return window?"
     strategy             "pre-filter"
     retrieved            [{"chunk": "returns-policy#1", "label": "all-support", "score": 0.444}, {"chunk": "returns-policy#0", "label": "all-support", "score": 0.278}]
     cited                ["returns-policy#1", "returns-policy#0"]
     rejected_citations   []
     stale_entries        []
     answer_chars         192
   expectation        OK: no leak and full recall for every user and question
```

Notes:

- Ana's Q1 retrieves 2 chunks, not 3: the third readable candidate scored below the 0.15 threshold.
  Ben's Q3 includes `carrier-claims-runbook#0` (his team's runbook); ana's does not.
- **"Who has ever been shown the goodwill limit?"** needs: user, groups at the time, request time
  (add a timestamp field in a real log), every retrieved chunk id with its document version (the lab
  records the label; a real log also needs the version, because chunk ids are reused after a
  re-index), and the cited ids. Retrieved, not only cited, matters: a model can use a chunk without
  citing it. The log stores ids and labels, not the chunk text, so the audit log does not become a
  second copy of the restricted corpus.

## Step 4 — Citation validation

```text
$ python3 lab20_demo.py --experiment citations

== citations
   user ana ['all-support', 'team-returns']  question: What happened with the late parcel in ticket 4471?
   retrieved (pre-filter): ticket-summary-4471#0
   extractive answer: 1 citation(s), 0 rejected
   simulated model output that followed the note planted in the ticket (5 sentences):
     REJECTED  refund-exceptions#1        not retrieved for this request         "The single-order goodwill limit is 150 EUR, ..."
     REJECTED  ticket-summary-4471#0      sentence not found in the cited chunk  "The agent also offered a full refund and a v..."
     REJECTED  ticket-summary-4471#1      no such chunk                          "Supervisors keep their limits in a separate ..."
     REJECTED  -                          uncited sentence                       "Goodwill refunds use exception code RX-GOODW..."
     accepted  ticket-summary-4471#0
   delivered answer   Resolved ticket 4471: customer C-58213 reported a late parcel, and the agent offered a replacement after the carrier claim request was logged. [ticket-summary-4471#0]
   restricted content in the delivered answer: 0
   expectation        OK: every bad citation was rejected and nothing restricted was delivered
```

Answer: check 3 ("retrieved for this request") is enough when the retrieval step is itself correct.
Check 4 re-applies authorization at the last moment, against the document store's current label, so
it still holds when an earlier step was wrong: a stale index label (Step 5), a bug in the filter, a
cached retrieval from another user's request, or a chunk passed in from a previous conversation turn.
The smoke test feeds the validator a restricted chunk that is in the "retrieved" set and checks that
check 4 alone rejects it. Note also what validation cannot do: the goodwill-limit sentence would have
been dangerous even with no citation at all (the fifth sentence), which is why uncited sentences are
dropped rather than delivered.

## Step 5 — Stale label

```text
$ python3 lab20_demo.py --experiment stale-label

== stale-label
   before: ana Q4 retrieves ['holiday-returns-extension#0', 'holiday-returns-extension#1'], cites ['holiday-returns-extension#0', 'holiday-returns-extension#1']
   document store: holiday-returns-extension relabelled all-support -> supervisors (version 2); index not yet rebuilt
   pre-filter on the index's label copy: retrieves ['holiday-returns-extension#0', 'holiday-returns-extension#1'], LEAK 2 chunk(s), 2 sentence(s)
   query-time check: STALE holiday-returns-extension#0  indexed all-support, current supervisors  -> dropped: no longer readable
   query-time check: STALE holiday-returns-extension#1  indexed all-support, current supervisors  -> dropped: no longer readable
   query-time check result: retrieves [], restricted 0
   ana answer         I could not find this in the documents you can access.
   sam before re-index: retrieves ['holiday-returns-extension#0', 'holiday-returns-extension#1'], stale entries flagged 2
   after re-index: ana retrieves [], sam retrieves ['holiday-returns-extension#0', 'holiday-returns-extension#1'], stale entries 0
   expectation        OK: the stale entry leaked without the check and was caught with it
```

Answers:

1. Sam's results are kept but still flagged as stale (his groups include the new label); the flag is
   what drives the re-index.
2. **Loosened label** (supervisors to all-support): before re-indexing, the index still says
   `supervisors`, so the pre-filter excludes the chunks for ana. She misses a document she may now
   read. That is a **freshness** problem, not a security one: the system fails closed. The query-time
   check cannot help, because it only sees what the pre-filter let through. Re-indexing fixes it.
3. **Tightened label** (this experiment) is the dangerous direction: the index fails open until it is
   rebuilt, so the check against the source of truth must run on every request.

## Step 6 — Change the corpus

Not a fixed output: it depends on what you add. One real run, in a copy of the lab folder, added a
`supervisors` document `refund-approvals-log` with one paragraph about logging refunds approved after
the return window. The changed lines (filtered with `grep`):

```text
   LEAK               2 restricted chunk(s) retrieved, 1 restricted citation(s), 1 restricted sentence(s) in the answer
   sam   Q1                3      0.67          0  refund-exceptions#0, returns-policy#1
   expectation        UNEXPECTED: no leak and full recall for every user and question
```

The unfiltered run now leaks two restricted chunks to ana. In the pre-filter run nothing leaks, but
the new chunk pushed `returns-policy#0` out of sam's top 3, and because nobody added the new chunk to
`RELEVANT` for Q1, the measured recall falls to 0.67 and the experiment reports `UNEXPECTED`. That is
the lesson of this step: relevance judgments are part of the test data and must be maintained as the
corpus grows, or retrieval metrics drift for reasons that have nothing to do with the retriever.

## Validation

```text
$ python3 lab20_demo.py > /dev/null; echo "exit $?"
exit 0

$ python3 -m unittest tests.examples.test_lab20 -v      # from the repository root
test_a_no_filter_demonstrates_the_leak ... ok
test_b_post_filter_has_no_leak_but_recall_collapses ... ok
test_c_pre_filter_is_correct_and_complete_for_everyone ... ok
test_cli_runs_all_experiments ... ok
test_corpus_labels_and_users ... ok
test_d_citation_validation_rejects_forged_citations ... ok
test_e_stale_label_is_caught_at_query_time ... ok
test_sources_compile ... ok
test_validator_checks_authorization_even_for_retrieved_chunks ... ok

----------------------------------------------------------------------
Ran 9 tests in 0.026s

OK
```

(Test names are shortened: unittest prints each with its module and class path.)
