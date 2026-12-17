# Local operator guide

Tested with Windows, Node 26.13.0, npm 11.7.0, Edge and Playwright 1.66.0. Use the [README](../README.md) commands. The default server binds 127.0.0.1:4173 only. Build includes type checking. npm.cmd run dev rebuilds then starts. Edit .env only on the server. Empty HINDSIGHT_URL selects simulation.sqlite. Live uses live-<endpoint hash>.sqlite. Use a separate working directory for a different account. Never copy a live DB to another tenant.

Migrate creates tables. First launch seeds missing checkpoints. npm.cmd run seed attempts eligible deliveries and prints their status. Run it before startup and check for confirmed. The app retries on a 15-second sweep with capped backoff, up to four automatic attempts. In Memory trace use Retry & refresh, wait, and refresh again. When switching endpoints restart the process. On 429 wait before retry. On authentication failure replace the local key. No secret belongs in a browser field.

## Live twist

1. In 20 select INV-1042, Log event, Correction. Type “For this buyer include the goods receipt number in the subject.” Select Goods receipt number in subject. Preview then Confirm. Notes never become executable instructions.
2. Check Memory trace for searchable. Start a new tab, choose 20 then INV-1051. Expect a request for the number before drafting. Choose INV-1049 for the unrelated control, then INV-1038 to see the dispute hold. A new invoice with a receipt number can use it in the subject.
3. Reset demo → Replace this synthetic checkpoint only rotates this local synthetic snapshot. It discards manual edits there. Old remote banks are untouched. Reindex before replay. Keep all data fictional. Print evidence opens the browser print dialog.

CSV import expects a pasted header and at most 50 rows. Amount is minor units. Manual forms use major units. Empty due dates trigger review.

```csv
ref,buyer,issued,due,amount,currency,po,proof,grn
INV-1060,Kaveri Tools,2026-11-20,2026-12-10,125000,INR,PO-12,true,GR-55
```

## Private deployment

Use a single Windows host with persistent disk and a restricted local user. Copy tracked files only, run npm.cmd ci and npm.cmd run build, and keep .env and SQLite in the restricted working directory. Set PORT and COOLDOWN_DAYS in .env. Run migrate, seed and start. Access on the host or tunnel port 4173 using SSH local forwarding to 127.0.0.1:4173. Verify the badge and a fresh session before presenting. Never expose this unauthenticated server publicly. Stop with Ctrl+C before backing up the directory. No deployment was requested or performed.

To recreate footage use node pitch.mjs with the main instance running. For film.mjs use a separate clean live copy on PORT=4193, seed it fully, start it, then run node film.mjs from the original project with a private directory. This intentionally adds a correction in the second copy. The suite uses Edge, or set BROWSER_CHANNEL=chrome for smoke if installed. If Playwright needs its video tool run npx.cmd playwright install ffmpeg.


## Conflicting promises

If a later entry contradicts an unexpired promise, both comparison arms stop drafting. Open Log event → Correction and choose the incorrect dated promise in Withdraw prior fact. Preview the withdrawal before confirming. Check that the remaining date is correct. The original record stays visible as superseded. If several snoozes overlap, the longest current hold remains effective.
