import { expect, test, type Page } from "@playwright/test";
import { projects, timeline } from "../src/lib/data";

const pages = ["/", "/projects", "/experience", "/resume", "/bug-log", "/bug-log/62-cars-wrong-fuel", "/bug-log/one-account-two-owners", "/bug-log/twice-the-bus-stops", "/projects/carinfo", "/projects/neighbourhood-today", "/projects/bystander", "/projects/timevault", "/projects/mizan"];

for (const path of pages) {
  test(`${path} renders cleanly`, async ({ page }) => {
    const errors: string[] = [];
    page.on("pageerror", (e) => errors.push(e.message));
    const res = await page.goto(path);
    expect(res?.status()).toBe(200);
    await expect(page.locator("h1").first()).toBeVisible();
    const fits = await page.evaluate(() => document.documentElement.scrollWidth <= window.innerWidth);
    expect(fits, "page scrolls sideways").toBe(true);
    expect(errors).toEqual([]);
  });
}

test("unknown pages get the 404 with a suggestion", async ({ page }) => {
  const res = await page.goto("/projects/carinf");
  expect(res?.status()).toBe(404);
  await expect(page.locator("[data-suggest-list]")).toContainText("/projects/carinfo");
});

test("the shell opens and runs a command", async ({ page, isMobile }) => {
  await page.goto("/");
  // No waiting for the shell to load: an early key press or tap is queued.
  if (isMobile) await page.locator(".shell-hint .hint-open").tap();
  else await page.keyboard.press("/");
  const input = page.getByLabel("Console input");
  await expect(input).toBeVisible();
  await input.fill("cat carinfo");
  await input.press("Enter");
  await expect(page.locator("[data-console-open] pre").last()).toContainText("carinfo");
});

test("a ?cmd= link opens the shell and runs it", async ({ page }) => {
  await page.goto("/?cmd=grep%20flask");
  await expect(page.locator("[data-console-open] pre").last()).toContainText("timevault");
  await expect(page).toHaveURL(/\/$/);
});

test("the resume page and `cat resume` agree", async ({ page }) => {
  await page.goto("/resume");
  await expect(page.locator(".term-body h1")).toContainText("Aly Sibak");
  await page.goto("/?cmd=cat%20resume");
  await expect(page.locator("[data-console-open] pre").last()).toContainText("## Work experience");
});

// The upcoming co-op is a row on the timeline whose label follows the date, so it
// can't go on saying "upcoming" after it starts. The clock is pinned to check each stage.
for (const [when, label] of [
  ["2026-12-20", "upcoming"],
  ["2027-03-01", "now"],
  ["2027-09-15", ""],
] as const) {
  test(`the upcoming co-op reads "${label || "nothing"}" on ${when}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(`${when}T12:00:00`));
    await page.goto("/experience");
    const row = page.locator("ol li", { hasText: "Details to follow" });
    await expect(row).toContainText("Jan–Aug 2027");
    await expect(row.locator("[data-term]")).toHaveText(label ? `· ${label}` : "");
  });
}

test("the upcoming co-op stays off the resume", async ({ page }) => {
  await page.goto("/resume");
  await expect(page.locator(".term-body")).not.toContainText("Details to follow");
  await page.goto("/?cmd=cat%20resume");
  const out = page.locator("[data-console-open] pre").last();
  await expect(out).toContainText("## Work experience");
  await expect(out).not.toContainText("Details to follow");
});

// The resume is saved as a PDF from this page, and it is meant to be one page.
// Adding a project or a longer bullet can quietly push the last section onto a
// second one, which only shows up when someone prints it.
test("the resume prints on one page", async ({ page, isMobile }) => {
  test.skip(isMobile, "the print layout doesn't depend on the screen");
  await page.goto("/resume");
  await page.evaluate(() => document.fonts.ready);
  await page.emulateMedia({ media: "print" });
  const pdf = await page.pdf({ format: "Letter", printBackground: true, preferCSSPageSize: true });
  // Every page of a PDF is one `/Type /Page` object; `/Type /Pages` is the tree above them.
  const pages = (pdf.toString("latin1").match(/\/Type\s*\/Page[^s]/g) ?? []).length;
  expect(pages, "the resume spills onto a second page: shorten a bullet").toBe(1);
});

test("the theme choice survives navigation", async ({ page }) => {
  await page.goto("/projects");
  const before = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  await page.locator(".site-header [data-theme-toggle]").click();
  const after = await page.evaluate(() => document.documentElement.getAttribute("data-theme"));
  expect(after).not.toBe(before);
  await page.locator('.site-header a[href="/experience"]').click();
  await expect(page).toHaveURL(/experience/);
  expect(await page.evaluate(() => document.documentElement.getAttribute("data-theme"))).toBe(after);
});

test("Ctrl+K finds a project by technology", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard shortcut");
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("combobox")).toBeFocused();
  await page.keyboard.type("flask");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/projects\/timevault/);
});

test("the TimeVault demo tells 401 from 403", async ({ page }) => {
  await page.goto("/projects/timevault");
  const code = page.locator("[data-code]");
  await expect(code).toHaveText("403");
  await page.locator(".switch-row", { hasText: "Valid token" }).click();
  await expect(code).toHaveText("401");
});

test("cd in the shell goes to a page and the prompt follows", async ({ page }) => {
  await page.goto("/?cmd=cd%20projects");
  await expect(page).toHaveURL(/\/projects$/);
  await page.goto("/projects/carinfo?cmd=pwd");
  await expect(page.locator("[data-console-open] pre").last()).toHaveText("/home/aly/projects/carinfo");
  await expect(page.getByLabel("Console input").locator("xpath=../..")).toContainText("~/projects/carinfo$");
});

// The projects page was called Work until December 2026. Addresses under /work are
// redirected by vercel.json; the shell keeps its own old name working.
test("the shell still understands the old name, work", async ({ page }) => {
  await page.goto("/?cmd=cd%20work%2Fmizan");
  await expect(page).toHaveURL(/\/projects\/mizan$/);
  await page.goto("/?cmd=ls%20work");
  await expect(page.locator("[data-console-open] pre").last()).toContainText("carinfo");
});

// Pages show the command that "printed" them. Typing that command has to work.
test("the commands shown on the pages work in the shell", async ({ page }) => {
  const run = async (from: string, command: string) => {
    await page.goto(`${from}?cmd=${encodeURIComponent(command)}`);
    return page.locator("[data-console-open] pre").last();
  };
  await expect(await run("/projects/carinfo", "cat carinfo.md")).toContainText("canadian car research site");
  await expect(await run("/projects", "ls ../bug-log/")).toContainText("written up");
  await page.goto("/projects?cmd=" + encodeURIComponent("cd ../bug-log"));
  await expect(page).toHaveURL(/\/bug-log$/);
  for (const [arg, lands] of [
    ["../mizan", /\/projects\/mizan$/],
    ["..", /\/projects$/],
    ["../../experience", /\/experience$/],
    ["../..", /^https?:\/\/[^/]+\/$/],
  ] as const) {
    await page.goto("/projects/carinfo?cmd=" + encodeURIComponent(`cd ${arg}`));
    await expect(page).toHaveURL(lands);
  }
});

test("shell output links run commands", async ({ page }) => {
  await page.goto("/?cmd=ls%20projects");
  await page.locator("[data-console-open] pre").last().getByRole("button", { name: "mizan" }).click();
  await expect(page.locator("[data-console-open] pre").last()).toContainText("mizan");
});

test("theme green sticks across pages", async ({ page }) => {
  await page.goto("/?cmd=theme%20green");
  await expect(page.locator("html")).toHaveAttribute("data-crt", "green");
  await page.goto("/projects");
  await expect(page.locator("html")).toHaveAttribute("data-crt", "green");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("Mizan's demo shows a guessed ID reaching nothing", async ({ page }) => {
  await page.goto("/projects/mizan");
  const demo = page.locator("[data-owner-demo]");
  const code = demo.locator("[data-owner-code]");
  // Starts on someone else's record, with the owner in the query.
  await expect(code).toHaveText("404");
  await expect(demo.locator("[data-owner-sql]")).toContainText('eq(assets.userId, "riley")');
  // Without the owner in the query, the same guess changes their row.
  await demo.locator(".switch-row", { hasText: "Owner in the query" }).click();
  await expect(code).toHaveText("200");
  await expect(demo.locator("[data-owner-why]")).toContainText("changed Sam's record");
  // Your own record works either way.
  await demo.locator("[data-owner-id]").selectOption("a1");
  await expect(demo.locator("[data-owner-why]")).toContainText("One row matched");
});

test("the refresh guard holds back a drop of more than half, and only that", async ({ page }) => {
  await page.goto("/projects/neighbourhood-today");
  const demo = page.locator("[data-guard]");
  const verdict = demo.locator("[data-guard-verdict]");
  const rows = demo.locator("[data-guard-rows]");
  const set = async (n: number) => {
    await rows.evaluate((el: HTMLInputElement, v) => {
      el.value = String(v);
      el.dispatchEvent(new Event("input", { bubbles: true }));
    }, n);
  };
  await expect(verdict).toHaveText("Held back"); // starts on the interesting case
  await set(490);
  await expect(verdict).toHaveText("Held back");
  await set(500); // exactly half is not "more than half"
  await expect(verdict).toHaveText("Published");
  await set(1150);
  await expect(demo.locator("[data-guard-why]")).toContainText("up 15%");
});

test("Neighbourhood Today links into the live tools", async ({ page }) => {
  await page.goto("/projects/neighbourhood-today");
  const links = page.locator("#try").getByRole("link");
  await expect(links).toHaveCount(4);
  for (const path of ["/sort", "/fix", "/build", "/explore"]) {
    await expect(page.locator(`#try a[href="https://311-psi.vercel.app${path}"]`)).toHaveAttribute("rel", /noopener/);
  }
});

test("each decision has an anchor, and Ctrl+K opens straight to it", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard shortcut");
  await page.goto("/projects/mizan");
  await expect(page.locator("#authorization-by-construction-not-by-check")).toBeAttached();
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("combobox")).toBeFocused();
  await page.keyboard.type("authorization");
  await expect(page.getByRole("option", { name: /Authorization by construction/ })).toBeVisible();
  await page.getByRole("option", { name: /Authorization by construction/ }).click();
  await expect(page).toHaveURL(/\/projects\/mizan#authorization-by-construction-not-by-check/);
});

test("project pages say who the author is: contributor on team work", async ({ page }) => {
  const read = async (id: string) => {
    await page.goto(`/projects/${id}`);
    const raw = await page.locator('script[type="application/ld+json"]').first().textContent();
    return JSON.parse(raw ?? "{}");
  };
  const solo = await read("mizan");
  expect(solo.author?.name).toBe("Aly Sibak");
  expect(solo.contributor).toBeUndefined();
  const team = await read("bystander");
  expect(team.contributor?.name).toBe("Aly Sibak");
  expect(team.author).toBeUndefined();
});

test("the projects list shows each project's screenshot without a hover, inside its link", async ({ page }) => {
  await page.goto("/projects");
  const rows = page.locator(".project-list > li");
  await expect(rows).toHaveCount(projects.length);
  for (const { id } of projects) {
    const thumb = page.locator(`a.project-row[href="/projects/${id}"] img`);
    await thumb.scrollIntoViewIfNeeded();
    await expect(thumb).toBeVisible();
    expect(await thumb.evaluate((el) => getComputedStyle(el).filter)).toBe("none");
  }
});

/** How far down its page a project's picture has scrolled, in pixels. */
const scrolled = (page: Page, id: string) =>
  page.locator(`a.project-row[href="/projects/${id}"] img`).evaluate((el) => Math.abs(new DOMMatrix(getComputedStyle(el).transform).m42));

test("pointing at a project scrolls its picture through the page, and leaving puts it back", async ({ page, isMobile }) => {
  test.skip(isMobile, "needs a pointer");
  await page.goto("/projects");
  expect(await scrolled(page, "carinfo")).toBe(0);
  await page.locator('a.project-row[href="/projects/carinfo"]').hover();
  await expect.poll(() => scrolled(page, "carinfo")).toBeGreaterThan(40);
  // Only the one pointed at moves.
  expect(await scrolled(page, "mizan")).toBe(0);
  await page.mouse.move(0, 0);
  await expect.poll(() => scrolled(page, "carinfo")).toBe(0);
});

test("on a phone, a project's picture scrolls as it goes by", async ({ page, isMobile }) => {
  test.skip(!isMobile, "a touch screen has no hover");
  await page.goto("/projects");
  expect(await scrolled(page, "carinfo"), "the first picture starts at its top").toBe(0);
  const picture = page.locator('a.project-row[href="/projects/neighbourhood-today"] .project-thumb');
  const at = async (share: number) => {
    // Put the picture's middle at a share of the window's height, then read it.
    await picture.evaluate((el, s) => {
      const box = el.getBoundingClientRect();
      window.scrollBy({ top: box.top + box.height / 2 - window.innerHeight * s, behavior: "instant" });
    }, share);
    await page.evaluate(() => new Promise(requestAnimationFrame));
    return scrolled(page, "neighbourhood-today");
  };
  const low = await at(0.8);
  const high = await at(0.25);
  expect(high).toBeGreaterThan(low + 40);
});

test("the pictures stay still for anyone who asked for less motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/projects");
  await page.locator('a.project-row[href="/projects/carinfo"]').hover();
  await page.waitForTimeout(600);
  expect(await scrolled(page, "carinfo")).toBe(0);
});

test("each finished co-op shows its three strongest points and its stack", async ({ page }) => {
  await page.goto("/experience");
  const done = timeline.filter((t) => t.lane === "co-op" && !t.upcoming);
  expect(done.length).toBeGreaterThan(0);
  for (const term of done) {
    const row = page.locator("ol > li", { hasText: term.org });
    await expect(row.getByText(term.bullets![0])).toBeVisible();
    await expect(row.getByText(term.bullets![3])).toHaveCount(0);
    await expect(row.getByRole("list", { name: `Technologies at ${term.org}` }).getByRole("listitem")).toHaveCount(term.stack!.length);
  }
});

const writeUps = [
  { title: "62 cars with the wrong fuel", file: "62-cars-wrong-fuel", project: "carinfo" },
  { title: "One account, two owners", file: "one-account-two-owners", project: "mizan" },
  { title: "Twice the bus stops", file: "twice-the-bus-stops", project: "neighbourhood-today" },
];
for (const { title, file, project } of writeUps) {
  test(`"${title}" can be reached from home, the projects page and its project`, async ({ page }) => {
    await page.goto("/");
    await page.getByRole("navigation", { name: "Site" }).getByRole("link", { name: "bug.log" }).click();
    await expect(page).toHaveURL(/\/bug-log$/);
    for (const from of ["/bug-log", "/projects", `/projects/${project}`]) {
      await page.goto(from);
      await page.getByRole("link", { name: title }).click();
      await expect(page.locator("h1")).toContainText(title);
    }
    // Shared links show the post's own card, not the home page's.
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute("content", new RegExp(`/og/bug-log-${file}\\.png$`));
  });
}

test("the sign-in model shows the hole, and the fix that closes it", async ({ page }) => {
  await page.goto("/bug-log/one-account-two-owners");
  const model = page.locator("[data-takeover]");
  const people = model.getByRole("list", { name: "Who can open the account" }).getByRole("listitem");
  await expect(people).toHaveText(["stranger"]);
  await model.getByRole("button", { name: "continue with google" }).click();
  await expect(people).toHaveText(["stranger", "you"]);
  await expect(model.getByText("works", { exact: true })).toHaveCount(4);
  await model.locator("label", { hasText: "The fix" }).click();
  await expect(model.getByText("dead", { exact: true })).toHaveCount(4);
  await expect(people).toHaveText(["you"]);
  await model.getByRole("button", { name: "start over" }).click();
  await expect(people).toHaveText(["stranger"]);
});

test("Ctrl+K finds the bug write-up", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard shortcut");
  await page.goto("/");
  await page.keyboard.press("Control+k");
  await expect(page.getByRole("combobox")).toBeFocused();
  await page.keyboard.type("physics");
  await page.keyboard.press("Enter");
  await expect(page).toHaveURL(/\/bug-log\/62-cars-wrong-fuel$/);
});

test("screenshot tabs switch the picture", async ({ page }) => {
  await page.goto("/projects/carinfo");
  const shots = page.locator("[data-shots]");
  await expect(shots.locator("[data-shot='0']")).toBeVisible();
  await shots.getByRole("button", { name: "car page" }).click();
  await expect(shots.locator("[data-shot='1']")).toBeVisible();
  await expect(shots.locator("[data-shot='0']")).toBeHidden();
  await expect(shots.locator("[data-shot-path]")).toContainText("/car/");
});

test("g then p goes to the projects page, and g then w still does", async ({ page, isMobile }) => {
  test.skip(isMobile, "keyboard shortcut");
  for (const key of ["p", "w"]) {
    await page.goto("/experience");
    await page.keyboard.press("g");
    await page.keyboard.press(key);
    await expect(page).toHaveURL(/\/projects$/);
  }
});

test("a screenshot opens full size and closes", async ({ page }) => {
  await page.goto("/projects/mizan");
  await page.getByRole("button", { name: /^Enlarge:/ }).first().click();
  const dialog = page.locator("[data-zoom-dialog]");
  await expect(dialog).toBeVisible();
  await expect(dialog.locator("img")).toHaveAttribute("src", /\.webp$/);
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
});

test("/resume.txt is the plain-text resume", async ({ request }) => {
  const res = await request.get("/resume.txt");
  expect(res.headers()["content-type"]).toContain("text/plain");
  expect(await res.text()).toContain("# Aly Sibak");
});

test("pipes filter a command's output", async ({ page }) => {
  await page.goto("/?cmd=" + encodeURIComponent("cat resume | grep flask"));
  const out = page.locator("[data-console-open] pre").last();
  await expect(out).toContainText("Flask");
  await expect(out).not.toContainText("## Education");
  await page.getByLabel("Console input").fill("ls projects | wc -l");
  await page.getByLabel("Console input").press("Enter");
  await expect(page.locator("[data-console-open] pre").last()).toHaveText(String(projects.length));
});

test("diff compares two projects' stacks", async ({ page }) => {
  await page.goto("/?cmd=" + encodeURIComponent("diff carinfo mizan"));
  const out = page.locator("[data-console-open] pre").last();
  await expect(out).toContainText("--- carinfo");
  await expect(out).toContainText("+++ mizan");
});

test("the footer shows my local time", async ({ page }) => {
  await page.goto("/projects");
  await expect(page.locator("[data-local-time]")).toContainText(/\d:\d\d/);
});

test("the home page is the plain terminal entry", async ({ page }) => {
  await page.goto("/");
  const menu = page.getByRole("navigation", { name: "Site" });
  for (const name of ["Projects", "Experience", "Resume", "bug.log"]) {
    await expect(menu.getByRole("link", { name, exact: true })).toBeVisible();
  }
  await expect(page.locator("main")).toContainText("I build and debug production systems");
});
