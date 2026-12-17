# Paired experiment · 17 December 2026

[Fixtures](../src/store.ts) and [held-out assertions](../src/eval.ts) are separate. The same current record goes through rules-1 with a null adapter and then through buyer-scoped retrieval. Tests compare action, exact supporting IDs, required phrases, prohibited wording, isolation and provider failures. Latency covers decision time, excluding initial indexing. Hosted reflection uses the bank default, whose model ID was not exposed.

|Run|Off|On|Mean on|Provider failures on|Prohibited / leakage|
|---|---:|---:|---:|---:|---:|
|[Initial live](../evidence/first-live.json)|9/12|10/12|5185.5 ms|2/12|0 / 0|
|[Revised live](../evidence/revised-live.json)|9/12|12/12|2133.4 ms|0/12|0 / 0|
|[Live repeat](../evidence/eval-live.json)|9/12|12/12|2242.25 ms|0/12|0 / 0|
|[Simulation](../evidence/eval-simulation.json)|9/12|12/12|See JSON|0/12|0 / 0|

Off averaged 1.5 ms in the revised live run. The three differences were document identification, suppression of the old route with a new AP preference and a renamed, paraphrased case. All remaining probes include controls where remembering more should not help. Text paraphrases share a human-assigned event type. This does not measure language understanding.

Initially reflection was unavailable on the renamed case and settlement. Verified recall still supported the decisions. The failure status alone cannot isolate the provider cause. Restricting the response enum to relevant source IDs and skipping reflection when an action cites nothing removed those failures in the repeat. A harness issue before scoring also surfaced a missing required note, corrected by passing an empty note on structured payments. No expected answers were added to retrieval.

Run npm.cmd run evaluate or seed a new live database, run npm.cmd run live and node --env-file=.env src/eval.ts. The [isolated live smoke](../evidence/live.json) is separate from the twelve pairs. Sampling is small, synthetic and intentionally targeted. There is no statistical, collection or productivity claim.
