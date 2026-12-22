# alysibak.vercel.app

Personal portfolio for Aly Sibak. Built with [Astro](https://astro.build), styled with
Tailwind, deployed as a static site on Vercel.

Home, Projects (with a page each), Experience, and Resume, all rendered from one
content file, plus bug write-ups in Markdown and an interactive shell.

## Getting started

```bash
npm install
npm run dev
```

Open [http://localhost:4321](http://localhost:4321).

| Script            | Does                                        |
| ----------------- | ------------------------------------------- |
| `npm run dev`     | Dev server with HMR                         |
| `npm run build`   | Static build to `dist/` (+ `.vercel/output`) |
| `npm run preview` | Serve the production build locally          |
| `npm run check`   | `astro check` — types and template diagnostics |
| `npm run verify`  | Content check (also runs before every build) |
| `npm test`        | Browser and accessibility (axe) tests on desktop and phone, in every theme (build first) |
| `npm run links`   | Checks every external link still works      |

## Layout

```
src/
  pages/          index, projects, experience, resume, bug-log  (file-based routes)
  content/bug-log/  one Markdown file per bug write-up
  layouts/        Base.astro — <head>, nav, footer, console mount
  components/     Nav, Footer, ShellHint, DevToolsEgg, Console.tsx, and the
                  visuals: Flow, BugChart, AwardBadge,
                  GitGraph, DegreeBar, Screenshot, RepoStats, Prompt
  assets/shots/   project screenshots (optimized to AVIF/WebP at build)
  data/           github.json — fallback for the repo stats
  lib/
    data.ts       all site content lives here
    shots.ts      which screenshots each project shows, with alt text
    github.ts     repo languages and last push, fetched once per build
    shell.ts      command parsing for the console
  styles/         global.css — Tailwind entry + component classes
public/           favicon, robots.txt, security.txt
```

## Editing content

Everything user-facing — bio, projects, experience, the resume, and the shell's
command output — lives in `src/lib/data.ts`. Editing that file is usually the
whole job; the pages just map over it. The `/resume` page reads the same records
as the rest of the site, so update the resume there too. `/resume.txt` serves the
same resume as plain text (what `cat resume` prints), for `curl`.

Each project carries a case study (problem, constraints, decisions, outcome), a
diagram, its stack, a shorter `resume` entry, and a `catOutput` string, which is
what the console prints for `cat <project>`. When you edit a project, update each
of these: the pages, the resume, and the console read the same record but render
it differently.

A term that hasn't finished yet carries `upcoming: true` in the `timeline`. It
shows on the Experience page (labelled "upcoming", then "now" while it runs, by
date, in the browser) and on the degree bar, but it is left out of counts like
"two co-op terms" and off the resume. Take the flag off when the term ends; the
content check then asks for the counts in the copy to be updated, and warns if a
flag has outlived its term.

Three projects have a small interactive under "Try it": TimeVault
(`AuthDemo.astro`), Mizan (`OwnerQueryDemo.astro`) and Neighbourhood Today
(`RefreshGuardDemo.astro`). A project's `tryIt` links go under its demo, and each
must be on the allowlist like any other link. Every decision gets an anchor
(`#decision-title-as-a-slug`), and Ctrl+K searches decision titles.

## Screenshots and repo stats

Screenshots are taken from each app running locally on its seeded or public
data, saved as WebP in `src/assets/shots/`, and listed in `src/lib/shots.ts`.
Astro resizes them at build. The first one is also in the project's link preview.
The Projects page uses `page`, one tall picture of that page, and scrolls through
it when the project is pointed at (or, on a phone, as it goes by). An app that
fits on one screen has no `page` and shows its first screenshot, still.

## Bug write-ups

Each file in `src/content/bug-log/` is a post at `/bug-log/<file name>`. It stays
out of the build until its `draft` is `false`. Once one is published, `bug.log`
appears on the home menu, and the post is linked from the Projects page, from its
project's "The bug" section, and in Ctrl+K. The content check reads published
posts too, so their links have to be on the allowlist.

Project pages show the repository's languages and when it was last pushed to.
`src/lib/github.ts` asks the GitHub API once per build (set `GITHUB_TOKEN` to
avoid the anonymous rate limit); if that fails, it uses `src/data/github.json`.

## The console

Press <kbd>/</kbd> or <kbd>~</kbd> anywhere to open an interactive shell.
Supported commands are defined in `src/lib/shell.ts`: `help`, `whoami`, `ls`,
`cd <page>`, `pwd`, `cat <project>`, `grep <tech>`, `ping <project>`,
`git log`, `open <project>`, `mail`, `neofetch`, `man aly`, `history`,
`theme <mode>` (including `green` and `amber`), `tree`, `uptime`, `fortune`,
`cowsay`, `diff <a> <b>`, `ssh`, `date`, `echo`, `sudo hire aly`, `clear`,
`exit`, plus `ls -la` and `cat .plan`. Pipes work with `grep`, `head`, `tail`,
`wc`, `sort`, `uniq`, and `cowsay` (`cat resume | grep react`). Tab completes,
<kbd>→</kbd> takes the greyed-out suggestion, and history is kept between
visits. Commands and links in the output are clickable. Links like
`/?cmd=cat+carinfo` open the shell and run a command.

Keys: <kbd>Ctrl</kbd>+<kbd>K</kbd> opens site search; <kbd>g</kbd> then
<kbd>p</kbd>, <kbd>e</kbd>, <kbd>r</kbd>, or <kbd>h</kbd> goes to Projects,
Experience, Resume, or home. There's also a Konami code.

## Deployment

Vercel builds from `main` using `@astrojs/vercel`. Redirects for retired
routes (`/work`, `/skills`, `/contact`, and the old resume PDF) live in
`vercel.json`, along with the security headers. The Projects page was at `/work`
until December 2026, so its redirects need to stay.
