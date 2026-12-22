/**
 * Content integrity check. Runs on `npm run build` via the prebuild script.
 *
 * The site makes claims a recruiter can check against the resume, the repos,
 * and the live deployments. These rules are the structural guard against a
 * claim drifting out of line with what is actually verified.
 *
 * Plain ESM on purpose: the content module is TypeScript, so it is loaded
 * through Vite (already present via Astro) rather than a Node type-stripping
 * flag. If Astro can build on this Node version, this check can run on it.
 *
 * Run directly with:  npm run verify
 */
import { existsSync, readdirSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";
import { ALLOWED_URLS } from "./allowed-urls.mjs";

const root = fileURLToPath(new URL("..", import.meta.url));

async function loadContent() {
  const server = await createServer({
    root,
    configFile: false,
    logLevel: "silent",
    server: { middlewareMode: true, watch: null },
    appType: "custom",
  });
  try {
    return await server.ssrLoadModule("/src/lib/data.ts");
  } finally {
    await server.close();
  }
}

const {
  site,
  projects,
  timeline,
  leadership,
  experienceItems,
  highlights,
  teachingStats,
  teachingNote,
  teaching,
  skills,
  principles,
  coursework,
  commandOutputs,
} = await loadContent();

/** Dead or not-ours. Must never render. */
const BLOCKED_URL_SUBSTRINGS = ["hackcanada-judging", "mizan-app.fly.dev"];

const BANNED_PHRASES = [
  "passionate about",
  "i love building things that matter",
  "turning ideas into reality",
  "bringing ideas to life",
  "let's build something amazing",
  "innovative solutions",
  "cutting-edge",
  "leverage my skills",
  "tech enthusiast",
  "problem solver at heart",
  "always learning",
  "wearing many hats",
  "seamless",
  "robust and scalable",
  "delve",
  "in today's fast-paced world",
];

const errors = [];
const fail = (rule, detail) => errors.push(`[${rule}] ${detail}`);

/** Every string reachable from the content modules, with a path label. */
function collectStrings(value, path) {
  if (typeof value === "string") return [[path, value]];
  if (Array.isArray(value)) {
    return value.flatMap((v, i) => collectStrings(v, `${path}[${i}]`));
  }
  if (value && typeof value === "object") {
    return Object.entries(value).flatMap(([k, v]) =>
      collectStrings(v, `${path}.${k}`)
    );
  }
  return [];
}

const content = {
  site,
  projects,
  timeline,
  leadership,
  highlights,
  teachingStats,
  teachingNote,
  teaching,
  skills,
  principles,
  coursework,
  commandOutputs,
};
const allStrings = collectStrings(content, "content");

// Published write-ups are Markdown files, not data.ts, but they make claims too,
// so every rule below reads them as well.
const postsDir = new URL("../src/content/bug-log/", import.meta.url);
const publishedPosts = readdirSync(postsDir)
  .filter((f) => f.endsWith(".md"))
  .map((f) => ({ id: f.replace(/\.md$/, ""), text: readFileSync(new URL(f, postsDir), "utf-8") }))
  .filter((p) => /^draft:\s*false\s*$/m.test(p.text));
for (const p of publishedPosts) allStrings.push([`bug-log/${p.id}.md`, p.text]);

// 1. ownership is mandatory on team projects.
for (const p of projects) {
  if (p.role === "team" && !p.ownership?.trim()) {
    fail(
      "ownership",
      `project "${p.id}" is role:team but has no ownership line. A team project must state what Aly personally built.`
    );
  }
  if (p.role === "team" && p.teamSize == null) {
    fail("ownership", `project "${p.id}" is role:team but has no teamSize.`);
  }
  if (p.role === "solo" && p.ownership) {
    fail(
      "ownership",
      `project "${p.id}" is role:solo but carries an ownership line.`
    );
  }
}

// 2. Every decision needs a title and reasoning.
for (const p of projects) {
  if (p.caseStudy.decisions.length === 0) {
    fail("decisions", `project "${p.id}" has no decisions.`);
  }
  p.caseStudy.decisions.forEach((d, i) => {
    if (!d.title?.trim() || !d.reasoning?.trim()) {
      fail(
        "decisions",
        `project "${p.id}" decision ${i} is missing title or reasoning.`
      );
    }
  });
}

// 3. Every URL in content is on the allowlist.
const URL_RE = /https?:\/\/[^\s"'`,)\]]+/g;
for (const [path, str] of allStrings) {
  for (const url of str.match(URL_RE) ?? []) {
    const clean = url.replace(/[.,]$/, "");
    if (!ALLOWED_URLS.includes(clean)) {
      fail("url-allowlist", `${path} contains a non-allowlisted URL: ${clean}`);
    }
  }
}

// 4. No blocked URL anywhere, in any form (including bare hostnames).
for (const [path, str] of allStrings) {
  for (const blocked of BLOCKED_URL_SUBSTRINGS) {
    if (str.toLowerCase().includes(blocked)) {
      fail("blocked-url", `${path} references a blocked URL: ${blocked}`);
    }
  }
}

// 5. No banned phrase.
for (const [path, str] of allStrings) {
  const lower = str.toLowerCase();
  for (const phrase of BANNED_PHRASES) {
    if (lower.includes(phrase)) {
      fail("banned-phrase", `${path} contains a banned phrase: "${phrase}"`);
    }
  }
}

// 6. Award naming is exact where it appears.
const AWARD = "Best Use of Presage Technologies";
const bystander = projects.find((p) => p.id === "bystander");
if (bystander && bystander.award !== `${AWARD}, out of 800 participants`) {
  fail(
    "award-name",
    `Bystander award must read "${AWARD}, out of 800 participants". Found: "${bystander.award}"`
  );
}
for (const [path, str] of allStrings) {
  if (/1st place|first place|best overall/i.test(str)) {
    fail("award-name", `${path} inflates the award: "${str.slice(0, 80)}"`);
  }
}

// 7. Governor of Computing is university-level, never national or provincial.
//    Checked per whole record, not per field: the role title and the
//    description that miscasts it live in two different strings.
const scopeScopes = [
  ...experienceItems.map((e, i) => [
    `experienceItems[${i}]`,
    `${e.role} ${e.company} ${e.context} ${(e.details ?? []).join(" ")}`,
  ]),
  ...allStrings,
];
for (const [path, str] of scopeScopes) {
  if (/governor of computing/i.test(str) && /national|provincial/i.test(str)) {
    fail(
      "governor-scope",
      `${path} describes Governor of Computing as national or provincial. It is university-level: 2,300 Computing students at Guelph.`
    );
  }
}

// 8. Never "led" for the Java teaching appointment.
for (const [path, str] of allStrings) {
  if (/\bled\b[^.]{0,40}(lab|java)/i.test(str)) {
    fail(
      "teaching-verb",
      `${path} uses "led" for a teaching appointment. Use "appointed to support".`
    );
  }
}

// 9. Titles stay honest: no bare "Software Engineer".
for (const [path, str] of allStrings) {
  if (/software engineer(?!ing)/i.test(str)) {
    fail(
      "title-inflation",
      `${path} uses "Software Engineer". He is a CS co-op student.`
    );
  }
  if (/software engineering major/i.test(str)) {
    fail("title-inflation", `${path} says "Software Engineering major".`);
  }
}

// 17. No phone number anywhere on the site.
for (const [path, str] of allStrings) {
  if (/(\+?1[\s.-]?)?\(?\b\d{3}\)?[\s.-]\d{3}[\s.-]\d{4}\b/.test(str)) {
    fail("phone", `${path} looks like it contains a phone number. Don't publish one.`);
  }
}

// 12. Every principle points at a real project.
for (const p of principles) {
  if (!projects.some((proj) => proj.id === p.project)) {
    fail("principles", `principle "${p.rule}" points at unknown project "${p.project}".`);
  }
}

// 13. security.txt must not expire (RFC 9116 says under a year out) and must
//     name the same contact as the site.
const securityTxt = readFileSync(new URL("../public/.well-known/security.txt", import.meta.url), "utf-8");
const expires = new Date(securityTxt.match(/^Expires:\s*(.+)$/m)?.[1] ?? "");
const days = (expires.getTime() - Date.now()) / 86_400_000;
if (!(days > 30)) {
  fail("security-txt", `public/.well-known/security.txt expires ${expires.toISOString?.() ?? "(unreadable)"}. Push Expires out (max one year).`);
}
if (!securityTxt.includes(`mailto:${site.email}`)) {
  fail("security-txt", `security.txt Contact should be mailto:${site.email}.`);
}

// 14. The security headers must let the browser reach each live site, or the
//     status dots and \`ping\` silently fail.
const vercelConfig = JSON.parse(readFileSync(new URL("../vercel.json", import.meta.url), "utf-8"));
const csp =
  vercelConfig.headers?.flatMap((h) => h.headers).find((h) => h.key === "Content-Security-Policy")?.value ?? "";
for (const p of projects) {
  const live = p.links.find((l) => l.label === "Live")?.href;
  if (live && !csp.includes(new URL(live).origin)) {
    fail("csp", `vercel.json CSP connect-src is missing ${new URL(live).origin} (live site for "${p.id}").`);
  }
}

// 14b. A redirect that starts at a real page hides that page, and one that ends
//      nowhere is a dead link. The project pages were at /work until December
//      2026, so links shared before then have to keep landing on them.
const routes = new Set([
  "/",
  "/projects",
  "/experience",
  "/resume",
  ...projects.map((p) => `/projects/${p.id}`),
  ...(publishedPosts.length ? ["/bug-log", ...publishedPosts.map((p) => `/bug-log/${p.id}`)] : []),
]);
for (const { source, destination } of vercelConfig.redirects ?? []) {
  if (routes.has(source)) fail("redirects", `vercel.json redirects ${source}, which is a real page.`);
  if (!destination.includes(":") && !routes.has(destination)) {
    fail("redirects", `vercel.json sends ${source} to ${destination}, which isn't a page.`);
  }
}
for (const [source, destination] of [["/work", "/projects"], ["/work/:path(.*)", "/projects/:path"]]) {
  if (!vercelConfig.redirects?.some((r) => r.source === source && r.destination === destination)) {
    fail("redirects", `vercel.json no longer sends ${source} to ${destination}. Old links to the project pages would break.`);
  }
}

// 15. The npx business card (cli/card.mjs) says the same things as the site.
const cardSource = readFileSync(new URL("../cli/card.mjs", import.meta.url), "utf-8");
for (const [label, value] of [
  ["email", site.email],
  ["site URL", site.url],
  ["GitHub", site.github],
  ["LinkedIn", site.linkedin],
  ["role line", site.roleLine],
]) {
  if (!cardSource.includes(value)) {
    fail("npx-card", `cli/card.mjs is out of date: its ${label} should be "${value}".`);
  }
}

// 10b. The site URL in content matches the one Astro builds canonical links from.
const astroConfig = readFileSync(new URL("../astro.config.mjs", import.meta.url), "utf-8");
if (!astroConfig.includes(`site: "${site.url}"`)) {
  fail("site-url", `site.url (${site.url}) does not match \`site\` in astro.config.mjs.`);
}

// 10. The resume is a page on the site, not a download.
if (site.resume !== "/resume" || !existsSync(fileURLToPath(new URL("../src/pages/resume.astro", import.meta.url)))) {
  fail("resume", `site.resume should be "/resume", served by src/pages/resume.astro.`);
}

// 11. Employer work stays vague, matching the resume. Anything tied to an
//     employer describes the kind of work, never security findings or client
//     counts: that is the employer's information to disclose, not ours.
//     Personal projects are exempt.
const employerStrings = [
  ...collectStrings(experienceItems, "experienceItems"),
  ["commandOutputs.gitLog", commandOutputs.gitLog],
  ["commandOutputs.whoami", commandOutputs.whoami],
  ["site.description", site.description],
];
const CONFIDENTIAL_RE =
  /vulnerab|security\s+(defect|flaw|hole|issue|bug)|exploit|breach|misconfigur|\b\d[\d,]*\+?\s+(enterprise\s+)?(clients?|customers?|facilities|sites|tenants)\b/i;
for (const [path, str] of employerStrings) {
  const hit = str.match(CONFIDENTIAL_RE);
  if (hit) {
    fail(
      "confidentiality",
      `${path} mentions "${hit[0].replace(/\s+/g, " ")}" in employer work. Keep company work vague; no security findings.`
    );
  }
}

// 16. Counts written in words must match the timeline. "Two co-op terms" and
//     "four TA appointments" are typed by hand in several files, so adding a
//     term has to change them too. This names the line that went stale.
const NUMBER_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8 };
// `upcoming` terms are left out: "two co-op terms" means the ones that are done.
const laneCount = (lane) => timeline.filter((t) => t.lane === lane && !t.upcoming).length;
const WORD = "one|two|three|four|five|six|seven|eight|\\d+";
const countedPhrases = [
  { re: new RegExp(`\\b(${WORD}) co-op terms\\b`, "gi"), actual: laneCount("co-op"), what: "co-op terms" },
  { re: new RegExp(`\\b(${WORD}) (?:paid )?TA appointments\\b`, "gi"), actual: laneCount("teaching"), what: "TA appointments" },
];
function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((e) => {
    const path = `${dir}/${e.name}`;
    return e.isDirectory() ? sourceFiles(path) : /\.(ts|tsx|astro|md)$/.test(e.name) ? [path] : [];
  });
}
const srcRoot = fileURLToPath(new URL("../src", import.meta.url));
for (const file of sourceFiles(srcRoot)) {
  const text = readFileSync(file, "utf-8");
  for (const { re, actual, what } of countedPhrases) {
    for (const m of text.matchAll(re)) {
      const said = NUMBER_WORDS[m[1].toLowerCase()] ?? Number(m[1]);
      if (said !== actual) {
        fail("counts", `${file.slice(srcRoot.length - 3)} says "${m[0]}" but the timeline has ${actual} ${what}. Update the copy.`);
      }
    }
  }
}

// 17b. An `upcoming` flag that has outlived its term means the counts are stale.
//      A warning, not a failure: a build shouldn't break because the calendar moved.
const thisMonth = new Date().toISOString().slice(0, 7);
for (const t of timeline) {
  if (t.upcoming && t.end && t.end < thisMonth) {
    console.warn(`warning: "${t.role}" (${t.period}) is still flagged upcoming but ended. Remove the flag so the term counts, then update the "N co-op terms" copy.`);
  }
}

if (errors.length > 0) {
  console.error(`\ncontent verification failed (${errors.length}):\n`);
  for (const e of errors) console.error(`  ${e}`);
  console.error("");
  process.exit(1);
}

console.log(
  `content verified: ${projects.length} projects, ${experienceItems.length} roles, ${allStrings.length} strings checked.`
);
