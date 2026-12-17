import fs from "node:fs";
import assert from "node:assert/strict";
const read = (p) => fs.readFileSync(p, "utf8").trim();
const repository = "https://github.com/VrajeshChary/RecoverIQ";
for (const file of ["index.md", "publication.md", "video.md"])
  assert(read("submission/" + file).includes(repository));
let pending = 0;
for (let i = 1; i <= 5; i++) {
  const file = (f) => read("submission/slot" + i + "/" + f);
  const article = file("article.md"),
    titles = file("titles.txt").split(/\r?\n/),
    post = file("linkedin.txt"),
    comment = file("comment.txt"),
    reddit = file("reddit.txt");
  assert.equal(new Set(titles).size, 20);
  assert(
    titles.every(
      (t) => t.includes("Hindsight") && t.trim().split(/\s+/).length <= 10,
    ),
  );
  assert(
    article.startsWith("# " + titles[0] + "\n") ||
      article.startsWith("# " + titles[0] + "\r\n"),
  );
  const words = article
    .replace(/```[\s\S]*?```/g, "")
    .replace(/!\[.*?\]\(.*?\)/g, "")
    .replace(/\]\(.*?\)/g, "]")
    .split(/\s+/)
    .filter((x) => /[a-z0-9]/i.test(x)).length;
  console.log("Slot", i, words, "prose words,", post.length, "post characters");
  assert(words >= 1200 && words <= 1500);
  for (const url of [
    "https://github.com/vectorize-io/hindsight",
    "https://hindsight.vectorize.io/",
    "https://vectorize.io/what-is-agent-memory",
  ])
    assert(article.includes("](" + url + ")"));
  assert(
    article.includes("Code.in") &&
      post.includes("Code.in") &&
      post.includes("Hindsight agent memory"),
  );
  assert(post.length < 800);
  const lines = post.split(/\r?\n/);
  assert(lines.slice(0, 2).every((l) => l && !/https?:|#|\[\[/.test(l)));
  assert(!lines.slice(0, -1).join("").includes("#"));
  const tags = lines.at(-1).split(" ");
  assert(
    tags.length >= 3 &&
      tags.length <= 5 &&
      tags.every((t) =>
        /^#(AIAgents|AI|Hindsight|AgentMemory|AIMemory|LLM)$/.test(t),
      ),
  );
  for (const item of [article, post, comment, reddit])
    assert(item.includes(repository));
  assert(post.indexOf(repository) > post.indexOf(lines[1]));
  assert(comment.includes("https://github.com/vectorize-io/hindsight"));
  const link = reddit.split(/\r?\n/).at(-1);
  assert(
    (link === "[[ARTICLE_URL]]" || /^https:\/\//.test(link)) &&
      comment.includes(link),
  );
  const all = [article, ...titles, post, comment, reddit].join("\n");
  assert(!/hackathon/i.test(all));
  pending += (all.match(/\[\[.*?\]\]/g) || []).length;
}
assert(
  !/hackathon/i.test(
    read("submission/captions.srt") + read("submission/video.md"),
  ),
);
console.log(
  "Structural checks PASS.",
  pending ? "PENDING " + pending + " URL insertions" : "No placeholders",
);
if (pending && process.argv.includes("--publish")) process.exitCode = 2;
