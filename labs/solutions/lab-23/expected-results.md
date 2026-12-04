# Lab 23 — sample results

Runs on a laptop (macOS, Python 3.14.7; the same trace file, byte for byte, was produced with Python
3.9.6). Every block below is copied from a real run of the commands on the lab page, from inside
`labs/local/lab-23-agent-traces-tokens-and-cost/`. Nothing is random except the simulated latency
and the span ids, and both come from generators seeded with `--seed` (default 23), so the same command
prints the same numbers on any machine. The trace file goes to a new temporary directory on each run;
its path is shown here as `$TMPDIR/lab23-…`. Token counts are approximate (characters / 4) and costs
use the illustrative rates p_in = 0.5 CU and p_out = 2 CU per million tokens.

## Step 1 — Run the five tasks

```text
$ python3 lab23_demo.py
tasks: 5  seed: 23  budgets: 8 model calls, 30,000 tokens per task (measured, not enforced)
token counter: approx-chars-div-4 (approximate; real tokenizers differ)  rates: p_in 0.5 CU, p_out 2.0 CU per million tokens (illustrative)
wrote 48 spans in 5 traces to $TMPDIR/lab23-…/lab23-traces.jsonl

task status  model tool  tokens_in tokens_out  tokens_total  latency_ms   cost_cu  budget
T1   OK         3    2      4,386         77         4,463       2,334  0.002347  ok
T2   OK         4    3      6,315        139         6,454       4,515  0.003436  ok
T3   OK         4    3      6,300        140         6,440       5,646  0.003430  ok
T4   OK         2    1      3,103        136         3,239       2,174  0.001824  ok
T5   OK        11   10     31,322        312        31,634      12,516  0.016285  OVER: model calls 11 > 8; tokens 31,634 > 30,000
all            24   19     51,426        804        52,230              0.027321
latency (simulated ms, nearest-rank percentiles):
   task        n=5   p50    4,515   p95   12,516
   model_call  n=24  p50      809   p95    1,755
   tool_call   n=19  p50      133   p95      206

within-budget tasks: average 5,026 in / 123 out tokens, 0.002759 CU per task; x 3,000 tasks/day = 8.28 CU/day (lab prompt sizes)
planning assumption: 9,000 in / 600 out tokens, 0.005700 CU per task; x 3,000 = 17.10 CU/day

OVER BUDGET  T5: model calls 11 > 8; tokens 31,634 > 30,000  (60% of this run's cost)
```

Answer: T5 made 11 model calls against T2's 4 (2.75 times) but used 31,634 tokens against 6,454
(4.9 times). Every model call resends the system prompt, the tool schemas, and the whole
conversation, so each tool result is paid for again on every later call. T5's ten tool results,
mostly three knowledge-base articles each, make its later calls three times as large as its first.
The arithmetic for cost, for checking: T5 is 31,322 × 0.5 / 1,000,000 + 312 × 2 / 1,000,000 =
0.015661 + 0.000624 = 0.016285 CU, and 0.016285 / 0.027321 = 60% of the run.

The extrapolation line uses only T1 to T4: an average of 5,026 input and 123 output tokens is
0.002759 CU per task, or 8.28 CU per day at 3,000 tasks. The AtlasMart planning assumption (3 calls
of 3,000 in and 200 out) gives 17.10 CU per day; the lab's prompts are smaller than production ones.
If one task in five behaved like T5, the daily figure would be dominated by those tasks, which is the
case for a per-task budget.

## Step 2 — One trace

```text
$ python3 lab23_demo.py --show-trace T2
(summary as in Step 1, omitted)

trace db187662003ee1831ff3e098f79e173e  (T2, conversation sess-0002)
   +     0 ms  4,515 ms  invoke_agent atlasmart-support-agent  status=OK  in=6,315 out=139 cost=0.003436 CU
   +     0 ms  1,535 ms    chat scripted-planner-v1             in=1,377 out=19 finish=tool_calls
   + 1,538 ms     66 ms    execute_tool get_order               call_id=call_T2_01 args_hash=35fb3c254fab
   + 1,607 ms    574 ms    chat scripted-planner-v1             in=1,483 out=23 finish=tool_calls
   + 2,184 ms     79 ms    execute_tool check_refund_eligibility call_id=call_T2_02 args_hash=35fb3c254fab
   + 2,266 ms    639 ms    chat scripted-planner-v1             in=1,556 out=21 finish=tool_calls
   + 2,908 ms    116 ms    execute_tool search_kb               call_id=call_T2_03 args_hash=528d1e1abd5d
   + 3,027 ms  1,485 ms    chat scripted-planner-v1             in=1,899 out=76 finish=stop
first model-call span as written to the file:
{"attributes": {"atlasmart.cost.cu": 0.0007265, "atlasmart.model_call.index": 1, "atlasmart.tokens.counter": "approx-chars-div-4", "gen_ai.conversation.id": "sess-0002", "gen_ai.operation.name": "chat", "gen_ai.provider.name": "atlasmart.local", "gen_ai.request.max_tokens": 300, "gen_ai.request.model": "scripted-planner-v1", "gen_ai.response.finish_reasons": ["tool_calls"], "gen_ai.response.model": "scripted-planner-v1", "gen_ai.usage.input_tokens": 1377, "gen_ai.usage.output_tokens": 19}, "end_time_unix_nano": 1796374861535000000, "kind": "CLIENT", "name": "chat scripted-planner-v1", "parent_span_id": "9c098b32b37170c6", "span_id": "bab99503b7b887f9", "start_time_unix_nano": 1796374860000000000, "status": "OK", "trace_id": "db187662003ee1831ff3e098f79e173e"}
```

Check: 1,377 + 1,483 + 1,556 + 1,899 = 6,315 input tokens and 19 + 23 + 21 + 76 = 139 output tokens,
the task span's figures. The first call alone is 1,377 tokens: the system prompt and the six tool
schemas are sent before the task text says anything, which is why prompt caching of a stable prefix
matters for agents.

Answer: the hash covers only the arguments (`{"order_id": "AM-1002"}`), and both tools received the
same arguments, so the same hash is correct. The same hash on two consecutive spans of the same tool
means the agent repeated an identical call, the signal the AtlasMart loop-detection rule counts
(three in a row stops the task). The hash lets you detect that without storing order ids or query
text in telemetry.

## Step 3 — The runaway task

```text
$ python3 lab23_demo.py --show-trace T5
(summary as in Step 1, omitted)

trace 46d77dbf053feca7d9b855c15870400f  (T5, conversation sess-0005)
   +     0 ms 12,516 ms  invoke_agent atlasmart-support-agent  status=OK  in=31,322 out=312 cost=0.016285 CU
   +     0 ms    669 ms    chat scripted-planner-v1             in=1,380 out=19 finish=tool_calls
   +   672 ms     44 ms    execute_tool get_order               call_id=call_T5_01 args_hash=efe2606f077c
   +   719 ms  1,788 ms    chat scripted-planner-v1             in=1,484 out=24 finish=tool_calls
   + 2,510 ms    206 ms    execute_tool search_kb               call_id=call_T5_02 args_hash=cf0427553123
   + 2,719 ms    731 ms    chat scripted-planner-v1             in=1,810 out=24 finish=tool_calls
   + 3,453 ms    142 ms    execute_tool search_kb               call_id=call_T5_03 args_hash=4f75293571b8
   + 3,598 ms    820 ms    chat scripted-planner-v1             in=2,136 out=24 finish=tool_calls
   + 4,421 ms    127 ms    execute_tool search_kb               call_id=call_T5_04 args_hash=1888b12481ae
   + 4,551 ms    734 ms    chat scripted-planner-v1             in=2,484 out=23 finish=tool_calls
   + 5,288 ms    202 ms    execute_tool search_kb               call_id=call_T5_05 args_hash=6a1bcede61ad
   + 5,493 ms    809 ms    chat scripted-planner-v1             in=2,847 out=24 finish=tool_calls
   + 6,305 ms    123 ms    execute_tool search_kb               call_id=call_T5_06 args_hash=c787b250cf80
   + 6,431 ms    718 ms    chat scripted-planner-v1             in=3,193 out=24 finish=tool_calls
   + 7,152 ms    197 ms    execute_tool search_kb               call_id=call_T5_07 args_hash=7aae3b3cc7a4
   + 7,352 ms    674 ms    chat scripted-planner-v1             in=3,544 out=23 finish=tool_calls
   + 8,029 ms    179 ms    execute_tool search_kb               call_id=call_T5_08 args_hash=4ddf70b42e2b
   + 8,211 ms  1,732 ms    chat scripted-planner-v1             in=3,890 out=24 finish=tool_calls
   + 9,946 ms    199 ms    execute_tool search_kb               call_id=call_T5_09 args_hash=350466c86f71
   +10,148 ms    961 ms    chat scripted-planner-v1             in=4,113 out=25 finish=tool_calls
   +11,112 ms    157 ms    execute_tool search_kb               call_id=call_T5_10 args_hash=533fac664833
   +11,272 ms  1,241 ms    chat scripted-planner-v1             in=4,441 out=78 finish=stop
first model-call span as written to the file:
(one JSON line, omitted)
```

Answer: input per call rises by about 230 to 360 tokens per search (three articles, minus overlap
in what is re-retrieved), from 1,380 to 4,441. Summarizing older tool results into a line each would
flatten the slope: later calls would cost close to the first call plus one fresh result. If each
search returned ten articles, each step would add roughly three times as much text and the token
budget would trip well before the model-call budget. Every `args_hash` is different, so a detector
for identical consecutive calls never fires.

## Step 4 — Enforce the budget

```text
$ python3 lab23_demo.py --enforce --show-trace T5
tasks: 5  seed: 23  budgets: 8 model calls, 30,000 tokens per task (enforced)
token counter: approx-chars-div-4 (approximate; real tokenizers differ)  rates: p_in 0.5 CU, p_out 2.0 CU per million tokens (illustrative)
wrote 43 spans in 5 traces to $TMPDIR/lab23-…/lab23-traces.jsonl

task status  model tool  tokens_in tokens_out  tokens_total  latency_ms   cost_cu  budget
T1   OK         3    2      4,386         77         4,463       2,334  0.002347  ok
T2   OK         4    3      6,315        139         6,454       4,515  0.003436  ok
T3   OK         4    3      6,300        140         6,440       5,646  0.003430  ok
T4   OK         2    1      3,103        136         3,239       2,174  0.001824  ok
T5   STOP       8    8     18,878        185        19,063       8,211  0.009809  stopped: budget_exceeded.model_calls
all            21   17     38,982        677        39,659              0.020845
latency (simulated ms, nearest-rank percentiles):
   task        n=5   p50    4,515   p95    8,211
   model_call  n=21  p50      777   p95    1,755
   tool_call   n=17  p50      127   p95      206

within-budget tasks: average 5,026 in / 123 out tokens, 0.002759 CU per task; x 3,000 tasks/day = 8.28 CU/day (lab prompt sizes)
planning assumption: 9,000 in / 600 out tokens, 0.005700 CU per task; x 3,000 = 17.10 CU/day

STOPPED      T5: budget_exceeded.model_calls after 8 model calls, 19,063 tokens

trace 46d77dbf053feca7d9b855c15870400f  (T5, conversation sess-0005)
   +     0 ms  8,211 ms  invoke_agent atlasmart-support-agent  status=ERROR  in=18,878 out=185 cost=0.009809 CU
   (the first 16 child spans are identical to Step 3, up to and including execute_tool search_kb call_T5_08)
```

Answer: the check also belongs before each tool call (with the tool's typical result size, so the
next model call would still fit) and before the final answer is built; the eighth search ran and its
result was thrown away. The user should see that the task was stopped by a budget, what was found so
far, and a way to continue deliberately (a supervisor-approved budget extension or a narrower
question), never a silent truncation. Enforced or not, the trace shows the stop: status `ERROR` and
`error.type` = `budget_exceeded.model_calls` on the task span.

## Step 5 — Change the seed

```text
$ python3 lab23_demo.py --seed 7
tasks: 5  seed: 7  budgets: 8 model calls, 30,000 tokens per task (measured, not enforced)
(two header lines as before)

task status  model tool  tokens_in tokens_out  tokens_total  latency_ms   cost_cu  budget
T1   OK         3    2      4,386         77         4,463       3,224  0.002347  ok
T2   OK         4    3      6,315        139         6,454       3,900  0.003436  ok
T3   OK         4    3      6,300        140         6,440       4,224  0.003430  ok
T4   OK         2    1      3,103        136         3,239       2,537  0.001824  ok
T5   OK        11   10     31,322        312        31,634      11,243  0.016285  OVER: model calls 11 > 8; tokens 31,634 > 30,000
all            24   19     51,426        804        52,230              0.027321
latency (simulated ms, nearest-rank percentiles):
   task        n=5   p50    3,900   p95   11,243
   model_call  n=24  p50      722   p95    1,674
   tool_call   n=19  p50      132   p95      209
```

Answer: tokens and cost are identical, latencies all differ. With 5 tasks the nearest-rank p95 is the
5th value, the slowest task, so it describes T5 rather than the system. For a p95 to rest on more
than one observation you need at least 20 tasks per window (then the 95th percentile is the 19th
value and one slow task does not set it alone); a busy hour at AtlasMart (450 tasks, Phase 7B
assumption) gives plenty. Report percentiles per task type, too: T5-like tasks would otherwise hide
inside an average.

## Step 6 — Change a task

Two changes were run on a scratch copy of the lab folder. Appending "Where is order AM-1003?" as T6
adds a row like T1 and leaves T1 to T5 exactly as before, because T6 runs last and draws the last
numbers from the seeded generator (a task inserted earlier would shift the latencies after it):

```text
T6   OK         3    2      4,351         80         4,431       3,330  0.002335  ok
```

Changing `top=3` to `top=5` in `Tools.search_kb()` makes every search result larger. T1 has no
search and does not change; the others grow, and T5 breaks the token budget by a wider margin:

```text
T1   OK         3    2      4,386         77         4,463       2,334  0.002347  ok
T2   OK         4    3      6,542        139         6,681       4,526  0.003549  ok
T3   OK         4    3      6,509        140         6,649       5,657  0.003534  ok
T4   OK         2    1      3,320        136         3,456       2,181  0.001932  ok
T5   OK        11   10     36,948        314        37,262      12,847  0.019102  OVER: model calls 11 > 8; tokens 37,262 > 30,000
```

T2 grows by only 227 tokens because its one search is its last tool call, so the two extra articles
are sent to one later model call; T5's searches come early and each result is resent on every later
call (T5 grows by 5,628 tokens).
Re-run the smoke test after any change: it asserts relationships, so it still passes unless a second
task crosses a budget.
