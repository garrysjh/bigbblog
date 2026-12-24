import fs from "node:fs";
import path from "node:path";

const BLOG_DIR = path.resolve("src/content/blog");
const QUEUE_FILE = path.resolve("content-queue.md");
const WEBHOOK_URL = process.env.LINKEDIN_WEBHOOK_URL || "";
const NOW = new Date();

const summaryLines = [
  `# Content Cadence Run (${NOW.toISOString()})`,
  "",
];

// 1. Auto-publish any private (draft: true) blog post whose pubDatetime <= NOW
const publishedSlugs = [];
const files = fs.readdirSync(BLOG_DIR).filter(f => /\.(md|mdx)$/.test(f));

for (const file of files) {
  const fullPath = path.join(BLOG_DIR, file);
  const raw = fs.readFileSync(fullPath, "utf8");
  const fmMatch = raw.match(/^---\r?\n([\s\S]*?)\r?\n---/);
  if (!fmMatch) continue;

  const fm = fmMatch[1];
  const isDraft = /^draft:\s*true\s*$/m.test(fm);
  const pubMatch = fm.match(/^pubDatetime:\s*(.+)$/m);
  if (!isDraft || !pubMatch) continue;

  const pubDate = new Date(pubMatch[1].trim());
  if (Number.isNaN(pubDate.getTime()) || pubDate > NOW) continue;

  const updated = raw.replace(/^draft:\s*true\s*$/m, "draft: false");
  fs.writeFileSync(fullPath, updated, "utf8");
  const slugMatch = fm.match(/^slug:\s*(.+)$/m);
  const slug = slugMatch ? slugMatch[1].trim() : file.replace(/\.(md|mdx)$/, "");
  publishedSlugs.push(slug);
  summaryLines.push(`- **Published blog post:** \`${file}\` (slug: \`${slug}\`)`);
}

if (publishedSlugs.length === 0) {
  summaryLines.push("- No private draft blog posts were due for publication.");
}

// 2. Check content-queue.md for the next pending LinkedIn post
if (fs.existsSync(QUEUE_FILE)) {
  let queue = fs.readFileSync(QUEUE_FILE, "utf8");

  // Mark blog-001 published if its file is now draft: false
  for (const slug of publishedSlugs) {
    queue = queue.replace(
      new RegExp(`(- \\*\\*Status:\\*\\* )\`ready-to-publish\`([\\s\\S]{0,250}${slug})`),
      "$1`published`$2"
    );
  }

  // Find first LinkedIn block with Status: `pending`
  const liMatch = queue.match(
    /### \d+\. LinkedIn Post[\s\S]*?- \*\*ID:\*\* `(li-\d+)`\r?\n- \*\*Status:\*\* `pending`[\s\S]*?- \*\*Post Copy:\*\*\r?\n((?:  >.*\r?\n)+)- \*\*First Comment:\*\*\r?\n((?:  >.*\r?\n?)+)/
  );

  if (liMatch) {
    const [, postId, rawCopy, rawComment] = liMatch;
    const copy = rawCopy
      .split(/\r?\n/)
      .map(l => l.replace(/^  >\s?/, ""))
      .join("\n")
      .trim();
    const firstComment = rawComment
      .split(/\r?\n/)
      .map(l => l.replace(/^  >\s?/, ""))
      .join("\n")
      .trim();

    if (WEBHOOK_URL) {
      const resp = await fetch(WEBHOOK_URL, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          id: postId,
          copy,
          firstComment,
          triggeredAt: NOW.toISOString(),
        }),
      });
      if (!resp.ok) {
        throw new Error(`Webhook failed (${resp.status}): ${await resp.text()}`);
      }
      queue = queue.replace(
        new RegExp(`(- \\*\\*ID:\\*\\* \`${postId}\`\\r?\\n- \\*\\*Status:\\*\\* )\`pending\``),
        "$1`posted`"
      );
      queue += `\n| ${NOW.toISOString().slice(0, 10)} (Cloud Cron) | \`${postId}\` | Dispatched via LINKEDIN_WEBHOOK_URL | \`posted\` |\n`;
      summaryLines.push(`- **LinkedIn post dispatched:** \`${postId}\` via webhook.`);
    } else {
      summaryLines.push(
        `- **Next pending LinkedIn post:** \`${postId}\` (no \`LINKEDIN_WEBHOOK_URL\` secret configured yet — ready for manual/agent posting).`
      );
    }
  } else {
    summaryLines.push("- No pending LinkedIn posts found in `content-queue.md`.");
  }

  fs.writeFileSync(QUEUE_FILE, queue, "utf8");
}

const summaryText = summaryLines.join("\n") + "\n";
console.log(summaryText);
if (process.env.GITHUB_STEP_SUMMARY) {
  fs.appendFileSync(process.env.GITHUB_STEP_SUMMARY, summaryText, "utf8");
}
