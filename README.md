# RecoverIQ

RecoverIQ helps a small supplier choose the next invoice follow-up by checking confirmed buyer outcomes in Hindsight while keeping payment arithmetic in SQLite.

![Synthetic invoice with partial payment, recommended action and editable draft](evidence/console.png)

## Run on Windows

[GitHub repository](https://github.com/VrajeshChary/RecoverIQ) · [Submission evidence](https://github.com/VrajeshChary/RecoverIQ/blob/main/submission/index.md)

For a fresh checkout, run `git clone https://github.com/VrajeshChary/RecoverIQ.git` and enter the RecoverIQ directory.

Use Node 26.13.0, npm 11.7 and PowerShell from this directory. Use npm.cmd to avoid PowerShell script policy issues.

```powershell
npm.cmd ci
npm.cmd run migrate
npm.cmd run seed
npm.cmd run build
npm.cmd start
```

Open [the local console](http://127.0.0.1:4173). With no .env this is a labeled simulation. For live mode create .env from .env.example **only if absent**, set HINDSIGHT_URL and HINDSIGHT_KEY locally, then repeat migration, seed and start. Seed is idempotent. Wait for confirmed deliveries. Use only authorized synthetic data and allow for provider usage. See [runbook](docs/runbook.md).

## Try one decision

Choose **1 → Compare memory → 5 → E004**. Return to the top, choose **20**, open E015 and inspect Memory trace. ₹1,20,000 minus ₹30,000 stays ₹90,000. The baseline asks which document is missing. E004 identifies the PO and signed delivery note. E015 changes routing to accounts payable. The timeline retains superseded E006 for inspection.

![Same request compared with history disabled and enabled](evidence/comparison.png)

```mermaid
flowchart LR
  React --> Node
  Node --> SQLite
  SQLite --> Outbox --> Hindsight
  Hindsight --> Validation
  SQLite --> Validation
  Validation --> Rules --> React
```

The model returns tentative citations. Only recalled, authorized ledger facts guide wording. A dispute stops collection, and approval stays local. This single-operator demo uses a fixed date, explicit event labels and a limited preference vocabulary. It has no mailbox, automatic extraction, legal determination, public authentication or evidence-file storage.

## Verify

```powershell
npm.cmd run lint
npx.cmd prettier --check src *.mjs
npm.cmd test
npm.cmd run evaluate
npm.cmd run smoke
npm.cmd run live
node --env-file=.env src/eval.ts
```

The last two commands require a live endpoint. Run live evaluation against pristine seeded checkpoints. Smoke uses Edge on port 4187. The last two commands can create synthetic memory or incur usage. [Evaluation](docs/evaluation.md) · [Memory](docs/memory.md) · [Architecture](docs/architecture.md) · [60 seconds](docs/demo-60s.md) · [Business case](docs/business.md) · [Judging](docs/judging.md) · [Requirements](docs/requirements.md) · [Evidence index](submission/index.md) · [Readiness](progress.md).


[Narrated rehearsal with synthetic voice and English captions](evidence/rehearsal-synthetic-voice.mp4) · [Silent pitch](evidence/pitch-silent.webm) · [Silent walkthrough](evidence/walkthrough-silent.mp4) · [Clean verification output](evidence/clean-start.txt). For a local release audit with Git, Edge and the live server running, use node --env-file=.env audit.mjs. The team controls publication. Use node check.mjs --publish to block unresolved draft URLs.
