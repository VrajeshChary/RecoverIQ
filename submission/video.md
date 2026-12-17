# RecoverIQ · team recording plan

[Silent screen capture](../evidence/walkthrough-silent.mp4) · [Draft captions](captions.srt) · [Observed timings](../evidence/film.json)

## Narrated rehearsal

[Play the synthetic voice preview](../evidence/rehearsal-synthetic-voice.mp4) or inspect its [audio and caption checks](../evidence/audio-check.json). The stock computer voice is a timing reference. No team member supplied this speech. The 37 embedded English captions match the draft. The silent master remains available for recording approved team voices. Regenerate the rehearsal from the project root in Windows PowerShell with ./narration.ps1 using System.Speech, an installed English stock voice, ffmpeg and ffprobe.

## Title options
- How Hindsight Changed an Invoice Follow-Up
- One Buyer Correction, Two Different Drafts
- Why RecoverIQ Asked for a Receipt Number

## Narration and screen direction

|Start|Cursor action|Voiceover|
|---|---|---|
|00:00:00|Open INV-1042|A supplier has ninety thousand rupees outstanding on this invoice.|
|00:00:05|Point to paid amount|The original amount was one lakh twenty thousand. Thirty thousand has been paid.|
|00:00:11|Hover over message|The buyer asks, “Can you send the paperwork again?”|
|00:00:16|Point to queue|Which paperwork? Who should receive it? The last order might have the answer.|
|00:00:22|Show badge|This is RecoverIQ. The company and invoices are synthetic. The Hindsight connection is live.|
|00:00:30|Compare memory|Start with one earlier interaction. Both sides see exactly the same invoice.|
|00:00:36|Left card|Without buyer history the agent asks which document is missing.|
|00:00:42|Right card|At this checkpoint even the enabled side lacks a verified preference.|
|00:00:49|Select 5|Move to five interactions. These histories were indexed before recording.|
|00:00:55|Show document pair|Look for two specific documents in the new draft.|
|00:01:00|Highlight wording|The purchase order and signed delivery note worked together before.|
|00:01:05|Click E004|This is the source. It belongs to a previous order.|
|00:01:10|Read date|Nothing here says the new message has files attached.|
|00:01:15|Return to top, choose 20|Now change just the available history. A buyer correction has retired the sales route.|
|00:01:22|Watch comparison|The invoice balance is still ninety thousand rupees.|
|00:01:26|Point to AP|Use one consolidated reference through accounts payable.|
|00:01:30|Memory trace|Recall found both routes. The local ledger excluded the superseded source.|
|00:01:36|Point to reflection|Reflection can cite eligible sources. It cannot change the balance.|
|00:01:41|Close, hide comparison|Here is the editable draft. Let’s give the next invoice a new requirement.|
|00:01:48|Log event, Correction|The buyer wants a goods receipt number in the subject.|
|00:01:53|Select preference|Confirm that structured preference. The original note stays local.|
|00:01:57|Preview|Check the proposed record before saving.|
|00:02:02|Confirm|The ledger commits the correction and a pending delivery together.|
|00:02:08|Wait for response|The server retains a compact fact and checks whether its source is searchable.|
|00:02:14|Open fresh session|Indexing takes time. We can inspect the delivery or retry if necessary.|
|00:02:20|Select 20 again|Return to the same buyer in a fresh session.|
|00:02:26|Choose INV-1051|This invoice asks for supporting records in different words.|
|00:02:33|Compare memory|The receipt number is missing. The enabled side asks for it before drafting.|
|00:02:39|Show reference|That new reference points back to the correction we just confirmed.|
|00:02:44|Choose INV-1049|Switch buyers. The new subject requirement should stay behind.|
|00:02:50|Read clarification|This buyer gets a simple question about the documents they need.|
|00:02:55|Choose INV-1038|What if an earlier payment reminder worked, but delivery is disputed today?|
|00:03:01|Show hold|Both sides route to resolution. Neither produces a collection draft.|
|00:03:07|Show evidence|The operator can challenge the evidence, reject advice or record an outcome.|
|00:03:14|Select 5|Across twelve synthetic probes, nine passed without memory.|
|00:03:19|Show comparison|All twelve passed with memory on the revised live run.|
|00:03:24|End on evidence|That measures decisions, not cash collected. A person still controls every message.|

## Description draft

Source code and reproducible tests · https://github.com/VrajeshChary/RecoverIQ

RecoverIQ helps a small supplier decide which invoice needs attention and what evidence supports the next message. Watch a live Hindsight correction change the next invoice without transferring to another buyer. All data is synthetic. Decisions stay under human review. Explore the [Hindsight repository](https://github.com/vectorize-io/hindsight) and [documentation](https://hindsight.vectorize.io/).

## Production notes

Use the [one-minute route](../docs/demo-60s.md) as the condensed version of the comparison and trace sequence. For a retake run npm.cmd run seed, npm.cmd start and npm.cmd run live separately. Reference src/store.ts for event delivery, src/memory.ts for retrieval and evidence/live.json for process isolation. Never show the terminal environment.

Assign real work and track completion privately. Slot 1 explains the correction, 2 verifies live delivery, 3 checks the reported score, 4 edits and captions the capture, 5 narrates or checks the hold. Everyone reviews the final cut. Record consenting team voices over the 1080p footage. Align captions to actual speech, check levels and silence, review all frames for secrets, verify the repository link, verify legibility at normal playback and upload one approved public team video to YouTube. Use the silent master for recording.

## NanoBanana thumbnail prompt

Create a clean 16:9 engineering video thumbnail. Navy background, large off-white invoice slip with ₹90,000 at left. On the right highlight “Accounts payable” in green with a small E015 source chip and a curved arrow from a crossed-out sales label. Large high-contrast heading “One correction changed this draft”. No faces, private information or invented dashboards.
