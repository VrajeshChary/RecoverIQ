# Testing Hindsight With Twelve Paired Invoice Decisions

Nine of twelve invoice decisions passed without memory. The first live run with Hindsight passed ten. A second live run passed twelve. Reporting just the last number would obscure the most useful observation in the experiment. Two recommendations that had enough evidence to proceed still failed an integration check.

RecoverIQ suggests the next step for a supplier following up on outstanding invoices. Some decisions should depend on buyer history. Others become dangerous if history has too much influence. A buyer with a current delivery dispute might have responded well to payment reminders last month. Repeating that successful tactic now would be a mistake.

The challenge was to give the system credit for remembering an earlier document request while holding it accountable for leaving an unrelated decision alone. A single example of an improved draft would show what the product can do. It would say very little about when the product should abstain.

## Keeping the invoice still

The primary example has a deliberately vague message. The buyer asks whether the supplier can send the paperwork again. The invoice is eight days overdue, with ₹90,000 outstanding after a partial payment. There is no current promise, snooze or dispute. The two arms receive the same current events, amount, dates and human-confirmed request type.

The baseline has a reasonable action available. Ask which document is missing. The alternative receives identifiers from a buyer-specific Hindsight search. A local verifier filters those identifiers before any historical facts enter the decision. The same function then constructs both recommendations. The evaluation loop in src/eval.ts makes the difference explicit.

```ts
const a = await run(s, i, mode === "on" ? m : null);
const eligible = verify(s, i, a.hits);
```

A null adapter skips retrieval and reflection entirely. The evaluator can inspect the expected facts afterward, but those expectations never enter the baseline prompt. That matters because it is easy to build a nominally disabled comparison that still uses an earlier summary or a buyer-specific template.

![The same invoice asks for clarification on the left and names two supported documents on the right](../../evidence/five.png)

## Making the past reproducible

The demonstration has checkpoints after one, five and twenty earlier interactions. Each has a fresh workspace and separate buyer banks. The current invoice is equivalent across them. An early checkpoint cannot accidentally retrieve a later correction from a shared index, even if the wording of the correction would make it the strongest match.

At five interactions the useful source is E004. A prior order was accepted after the purchase order and signed delivery note were supplied. At twenty, E015 supersedes a sales route with a consolidated reference through accounts payable. The expected draft should retain the document clue and use the updated route. A generic follow-up with a more polished greeting earns no extra credit.

The renamed case changes the displayed buyer and paraphrases the request on another invoice with the same underlying buyer identity. That probes whether the application relies on a familiar label. The human-confirmed request type is unchanged. Claiming that this proves robust natural language extraction would go beyond what the experiment measures.

## Score the source as well as the action

A draft can name the correct document by accident. A routing instruction can sound plausible even when its only source has been replaced. The harness compares the expected identifiers with the identifiers actually attached to the decision. It also looks for prohibited language and checks whether a selected source belongs to the eligible set.

One limitation of exact array comparison is that order matters. Two equivalent sets in different orders could receive different scores. The rules currently produce a stable order, so that tradeoff keeps failures easy to inspect. An experiment with multiple valid orderings should normalize them or explicitly score ranking quality.

The controls include a pending promise, an already settled invoice, an open dispute, a snooze and an overpayment. These cases should produce no collection draft. Another buyer provides irrelevant history. The correct outcome is still a clarification. A model that always suggests the most common document pair would fail a control even if it looked impressive on the main example.

## Treat a degraded result as evidence

The initial run flagged reflection failures on the renamed example and a settlement. The trace preserved the verified recommendation in both cases. A product could reasonably let an operator proceed with that limitation visible. The evaluation still counts the degraded integration as a failure. Otherwise a permanently unavailable synthesis step might remain invisible in a favorable action score.

The revision removed a redundant request. A settled invoice cites no historical process, so there is nothing for reflection to evaluate. For decisions with references, the response schema now enumerates the permitted identifiers. The server validates the response again and permits a single additional attempt before exposing the limitation.

The same twelve pairs passed in the next enabled run. Mean decision latency with memory fell from about 5.19 seconds to 2.13 seconds. The revised disabled arm averaged 1.5 milliseconds. Those numbers exclude initial indexing and include many cases that need little work. They are a poor estimate of how long an individual operator will wait on a difficult case.

There is another reason to keep the original report. A provider can behave differently on two successive runs. The revised result is consistent with the narrower request helping, but this experiment cannot assign the improvement to one change with certainty. Repeating each condition across independent banks would make a stronger follow-up study.

The most informative summary is the list of three differences. The agent identified relevant documents, changed a recipient after a correction and carried that instruction into a renamed example. The remaining cases set boundaries on acceptable behavior. No measured result here establishes a change in actual collections, staff time or business revenue.



## A case worth adding

A useful extension would deliberately remove the newest routing source from a returned result while leaving the obsolete instruction available. The expected behavior is selective abstention. The document clue can still guide a question, but the retired route must stay out of the message. That case distinguishes a system that validates old facts against the ledger from one that merely ranks whatever it sees.

Another extension would compare the time an operator spends reviewing each result. A longer answer with two citations could save time on a familiar order and cost time when the instructions are genuinely ambiguous. A useful measurement would include the time spent opening the sources and correcting the recommendation. It would also count a wrong recipient separately from a minor wording edit. Combining the two into an average quality score would hide a costly class of errors.

## Reproduce the decision

The [RecoverIQ repository](https://github.com/VrajeshChary/RecoverIQ) includes the application, synthetic fixtures and test results.

Install the locked packages under Node 26, then use npm run evaluate for a quick offline check. Open evidence/eval-simulation.json and group the rows by case name. Compare the action, supporting identifiers, prohibited language flag and isolation flag before looking at the aggregate. This catches changes that leave the overall fraction unchanged.

For an actual retrieval experiment, configure an authorized endpoint and server credential locally, seed a fresh database with npm run seed, then execute node --env-file=.env src/eval.ts. The result lands in evidence/eval-live.json. The command assumes pristine checkpoints. Reusing a demonstration bank after a judge adds a preference changes the experiment. Keep a separate copy for those interactions.

Look especially at the row with the renamed buyer. Its current message is paraphrased, but an operator still supplies the document request category. Treat the result as a test of identity and structured decisions. A separate text classification experiment would need unlabelled inputs, an extraction step, ambiguous cases and human review of the resulting labels.

For the implementation behind these calls, see the [Hindsight source repository](https://github.com/vectorize-io/hindsight) and the [Hindsight documentation](https://hindsight.vectorize.io/). The [guide to agent memory](https://vectorize.io/what-is-agent-memory) gives useful background on carrying experience across sessions.

Project discussion · [Code.in](https://code.in/)
