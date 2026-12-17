# Turning Hindsight Citations Into Reviewable Invoice Decisions

Selecting E004 in the invoice console jumps to an older order. The highlighted row records that a purchase order and a signed delivery note were accepted. Back at the top of the page, the current order still lists its delivery proof as unconfirmed. A useful evidence link has to preserve that distinction.

The software is RecoverIQ, a small workspace for following up on supplier invoices. The front door is a queue of buyers, outstanding balances and short status labels. An operator chooses a row and sees the buyer's message next to an editable recommendation. There is no need to phrase a question for a chatbot before discovering what needs attention.

Consider a buyer asking for the paperwork again. A previous order gives the operator a useful lead. It does not establish that the same paperwork exists for the new order, that it has been attached to an email or even that the buyer wants exactly those documents this time. How the interface presents evidence can quietly erase those distinctions.

## Start with a phrase a person can question

The comparison puts two drafts side by side. Without memory, the first asks which document the buyer needs. The second can ask whether the buyer means the purchase order and signed delivery note. The words naming those documents are highlighted. Below them is the reference E004. The operator can move directly from a claim to the event that makes it worth considering.

![Highlighted E004 outcome with its original date, invoice and accepted documents](../../evidence/source.png)

At the next checkpoint the highlighted text changes again. It includes accounts payable and a consolidated reference. Two sources now appear. One explains the documents. The other explains the recipient. An operator uncertain about the destination can inspect E015 without reading every reminder, receipt and acknowledgment in the history.

The implementation uses ordinary anchors. This is the rendering fragment in src/ui.tsx.

```tsx
const refs = (ids: string[]) =>
  ids.map((id) => (
    <a key={id} href={"#e" + id}>
      {id.slice(0, 8)}
    </a>
  ));
```

Long identifiers take up less room in the recommendation, while the anchor target uses the full value. The timeline renders the full reference beside the event type and date. A target style highlights the row after navigation. There is no generated summary between the link and the original local record.

That small implementation has an accessibility advantage. A keyboard user can activate a normal link and the browser knows how to navigate to the target. It also has a limitation. Two long identifiers could share the same visible prefix. A larger installation should detect collisions or assign stable human-readable aliases within the workspace. A short display label is convenient only while it distinguishes the records people need to discuss.

## Separate the evidence from the machinery

The main screen needs to answer what to do and why. The trace serves a different reader. It shows which compact statement was retained, how many delivery attempts occurred, which references came back from recall and whether reflection found tentative support. The trace can show a source that never appears in the recommendation.

That happened during the live demonstration. The historical sales route remained searchable after a correction moved references to accounts payable. A reviewer could see both identifiers in recall and follow the correction in the ledger. The old record had a superseded label. Showing that history makes a surprising search result easier to explain without presenting the earlier route as current advice.

The trace is intentionally narrow. It contains status information and source identifiers, with generated prose excluded from the final buyer message. A pasted note could contain an instruction directed at the application. It remains text in a local record. Retention uses a confirmed vocabulary and the server controls which operations can run.

## Give rejection a durable meaning

An editable draft solves only part of the human review problem. If someone changes the wording and presses approve, what exactly was approved? RecoverIQ stores a recommendation snapshot and the edited text with the human decision. A later recommendation can differ. The previous decision remains separately labeled so the operator can see what happened before.

A version check guards against approving stale context. Suppose another tab records a payment while the first tab still shows an older outstanding amount. The older draft should be reviewed again. The server checks the invoice version and the ledger revision before recording a decision. In a small workspace this is conservative. Even some unrelated edits can force a refresh. A larger system could narrow the check to a dependency set for the individual recommendation.

Copying is a different action. It places text on the clipboard. It does not record a reminder as sent, start a cooldown or change a payment balance. The product has an explicit event for an operator who confirms a reminder was actually sent. That extra step prevents a convenient UI action from becoming an inaccurate business record.

## Review the paper version

The printable packet answers a narrower question than the interactive comparison. It shows a working record for human review with the invoice reference, dates, payments, outstanding amount and recorded document status. It lists current invoice events. Cross-invoice suggestions and internal synthesis stay out of the packet.

An important consequence is that the printed record cannot explain every word in a suggested draft. That is a deliberate tradeoff. Someone verifying a payment should not have to disentangle a previous order's document preference from the current order's financial events. Someone reviewing the recommendation can use the linked timeline in the application instead.

The browser test also exercises a long buyer label and a large balance on a narrow viewport. The queue moves behind a return control. This gives the invoice its own column without forcing the amount and the recommendation into a cramped two-pane layout. The same source links remain available.

The recorded comparison groups references beneath the draft. A subsequent interface revision also links each highlighted process phrase directly to its matching event. That gives a reviewer two routes into the timeline. The right test is whether a reviewer can identify the evidence for one disputed phrase without reverse engineering the entire recommendation.



One small detail deserves a usability test of its own. When a reviewer follows a link far down a long history, returning to the edited draft should preserve the text and the point of attention. Ordinary in-page navigation preserves component state here. Switching invoices reloads a different recommendation. Someone partway through a lengthy edit may reasonably expect a warning before leaving it. That is an open design issue for a production workflow.

## Reproduce the decision

The [RecoverIQ repository](https://github.com/VrajeshChary/RecoverIQ) includes the application, synthetic fixtures and test results.

On a clean seeded copy of RecoverIQ, open Compare memory and choose five prior interactions. Activate the short E004 link with a keyboard. Check that the browser lands on the dated event for the earlier invoice, that the note describes acceptance and that the current invoice still has its own evidence status. At twenty interactions inspect E015 and follow the link to the superseded claim.

Run npm run smoke after building the project to exercise the local browser flow. The test launches an isolated database, enters an edited draft, copies it, approves locally and rejects a later suggestion. It also reloads the page, switches to a different invoice, checks the dispute view and exercises a phone viewport. This is an offline interaction test. Use npm run live separately with a configured service to check the retrieval boundary.

Finally open print preview. A colleague reviewing the record should see the invoice, recorded payments and the dated source events. Check that a tentative synthesis has not been turned into a statement about what the buyer actually said.

For the implementation behind these calls, see the [Hindsight source repository](https://github.com/vectorize-io/hindsight) and the [Hindsight documentation](https://hindsight.vectorize.io/). The [guide to agent memory](https://vectorize.io/what-is-agent-memory) gives useful background on carrying experience across sessions.

Project discussion · [Code.in](https://code.in/)
