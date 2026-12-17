# How RecoverIQ Retires Obsolete Routes Recalled by Hindsight

Hindsight returned the old sales route and its replacement in the same search. The invoice draft mentioned only accounts payable. Open the trace and both references are still there. Open the recommendation and one has disappeared. That difference is the most interesting part of a small invoice follow-up application called RecoverIQ.

The buyer had once accepted a reference through sales. Later, the buyer asked for one consolidated reference through accounts payable. Both statements describe something that happened. A search engine that found only the newer instruction would make the demonstration look simpler, but it would leave a difficult question unanswered. What happens when the obsolete instruction is the best textual match for the next request?

## The original ambiguity

The synthetic invoice is eight days overdue. It started at ₹1,20,000 and has one confirmed payment of ₹30,000. The latest buyer message asks for the paperwork again. Nothing in that sentence tells the supplier which forms to check or which department should receive them. An operator opening the conversation for the first time has a reasonable question to ask before taking any further action.

In the comparison with memory disabled, the agent asks which document is missing. That is a useful answer. It avoids making up an attachment and keeps the amount correct. It also sends a familiar piece of research back to the operator. Someone who worked on the previous order might know that this buyer accepted a purchase order and a signed delivery note together.

The first useful piece of evidence comes from an earlier invoice. Source E004 records that pair of documents being accepted. With that history available, the assistant can ask whether those are the documents the buyer means. There is still no evidence that the supplier has attached either file to a new message. The change in wording is deliberately small.

![Comparison highlights accounts payable and the document pair beside E015 and E004](../../evidence/comparison.png)

## Preserving a correction

The second change concerns the recipient. E006 records a sales desk route. E015 records a correction and points back to E006. In the interface the older record remains readable, complete with its date and a superseded label. Deleting the earlier record would make it hard for a reviewer to explain an old decision. Keeping both without recording their relationship would force every future reader to interpret a conflict.

The ledger implements a simple operation in src/rules.ts. The following lines are the body of the active event filter.

```ts
const valid = events.filter((e) => dateOf(e) <= today);
const old = new Set(valid.map((e) => e.replaces));
return valid.filter((e) => !old.has(e.id));
```

The order matters. A correction with a future occurrence date cannot withdraw a fact today. A replacement that has already occurred can. When a claim has been withdrawn, a later withdrawal of its replacement does not automatically reinstate it. The operator needs to confirm a new preference. That choice makes an accidental return to a retired recipient less likely.

A second filter deals with several active routing facts. It considers the most recently recorded applicable route in the buyer ledger. A returned route has to match that choice. The important detail is where the candidate list comes from. The application can reject an old route because the ledger knows it has changed. It cannot supply the new route to the agent unless retrieval actually returns evidence for it.

## Try losing the better result

Imagine that a search returns only E006. A naive system might sort the search results by date and use the newest item it sees. With one result, the wrong route wins every time. RecoverIQ instead checks the returned reference against all applicable withdrawals for this buyer. E006 fails. If E004 also came back, the operator still gets the document suggestion. The draft loses just the routing instruction.

Now imagine a search that returns E015 twice, once from each of two extracted facts. There is still only one underlying event. The verifier walks the authoritative records and checks membership in the returned identifiers. That makes duplicate hits contribute one source. A repeated fact cannot become two independent endorsements by accident.

There is another subtle failure mode in this example. An earlier order also has a payment promise. A search for payment paperwork can easily surface that promise alongside the routing evidence. The amount on the current invoice is computed from its own entries. The cross-invoice preference path has no operation that credits an account. A perfectly accurate memory about another invoice can therefore be irrelevant to this calculation.

## Why use reflection at all?

The server asks Hindsight which eligible references support the current process. The allowed identifiers come from the proposed decision. The response is tentative and validated before display. If the service replies with a reference outside that list, the application can try once more. After that the trace reports a limitation. The final wording still follows verified facts and local rules.

This design gives reflection a narrow job. It can expose agreement or uncertainty about the sources selected for review. It has no power to select a recipient that the verifier excluded. For this particular workflow the operator benefits more from following a short reference back to a correction than from reading a polished paragraph about what the buyer probably intended.

The largest limitation is the fixed vocabulary. A buyer could say that sales remains appropriate for spare parts while accounts payable handles equipment orders. The current routing field cannot represent that distinction. A production extension would need explicit conditions, a way to record exceptions and a review state when two conditions overlap. Mapping that message to a single global preference would erase precisely the detail that matters.

The useful design question is whether a person can find the rule that suppressed an old instruction, inspect the evidence and challenge the result. Searching for the right record solves only part of that problem. The rest lives in the relationship between two ordinary events.



There is a human cost to both kinds of error. Using the retired address sends the operator back through a failed handoff. Refusing to suggest anything when the right evidence is available creates unnecessary research. A useful review screen should make those errors distinguishable. Here the operator can compare the list of retrieved records with the much shorter list selected for the draft. That comparison also gives an engineer a starting point for a bug report without copying a private customer conversation.

## Reproduce the decision

The [RecoverIQ repository](https://github.com/VrajeshChary/RecoverIQ) includes the application, synthetic fixtures and test results.

Start a clean copy of RecoverIQ with Node 26, install the locked packages with npm ci and build the browser bundle with npm run build. Configure the server with an authorized Hindsight endpoint in its local environment. Run npm run seed, wait for confirmed deliveries and start the application with npm start. The badge should identify a live connection. Without a URL, the app runs a separate simulation. That path is useful for exercising local rules but says nothing about what a remote search would return.

Select the twenty interaction checkpoint and open the comparison on the first invoice. Look for E015 beside the recommendation, then inspect the retain and recall lists. Going back to the five interaction checkpoint should remove the routing instruction while preserving the document clue. Going back once more should remove both. Each checkpoint has a separate workspace identity, so moving backward does not ask a model to pretend it has forgotten a later fact.

For a more demanding check, withdraw a source in an isolated demo copy and look again before any replacement becomes searchable. A generic question is acceptable in that interval. Reviving the retired contact would mean a boundary has failed.

For the implementation behind these calls, see the [Hindsight source repository](https://github.com/vectorize-io/hindsight) and the [Hindsight documentation](https://hindsight.vectorize.io/). The [guide to agent memory](https://vectorize.io/what-is-agent-memory) gives useful background on carrying experience across sessions.

Project discussion · [Code.in](https://code.in/)
