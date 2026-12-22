import {
  commandOutputs,
  countTerms,
  getProject,
  liveUrl,
  principles,
  projectIds,
  projects,
  site,
  teachingStats,
  timeline,
} from "./data";
import type { ThemeChoice } from "./theme";

export const COMMANDS = [
  "help",
  "whoami",
  "ls",
  "cd",
  "pwd",
  "cat",
  "grep",
  "ping",
  "git",
  "open",
  "neofetch",
  "man",
  "history",
  "theme",
  "mail",
  "tree",
  "uptime",
  "fortune",
  "cowsay",
  "date",
  "echo",
  "diff",
  "ssh",
  "sudo",
  "clear",
  "exit",
] as const;

/** Full commands offered as you type, after your own history. */
export const SUGGESTIONS = [
  "help",
  "whoami",
  "cat resume",
  ...projectIds.map((id) => `cat ${id}`),
  "cd projects",
  "cd experience",
  "cd resume",
  "git log",
  "grep react",
  "ping carinfo",
  "neofetch",
  "man aly",
  "sudo hire aly",
  "theme green",
  "theme amber",
  "tree",
  "uptime",
  "fortune",
  "cowsay hire aly",
  "cat resume | grep python",
  "fortune | cowsay",
  "ls -la",
  "diff carinfo mizan",
];

export type ShellLine =
  | { type: "prompt" }
  /** cwd: where the command was typed, for its prompt. */
  | { type: "input"; text: string; cwd?: string }
  /** diff: colour rows by their +/- prefix. */
  | { type: "output"; text: string; variant?: "error" | "dim"; diff?: boolean }
  | { type: "system"; text: string };

export type ShellState = {
  history: string[];
};

export type ExecuteResult = {
  lines: ShellLine[];
  state: ShellState;
  openUrl?: string;
  /** A mailto: link to follow. Separate from openUrl, which opens a tab. */
  mailto?: string;
  theme?: ThemeChoice;
  /** A live site to time; the console prints the answer when it arrives. */
  ping?: { id: string; url: string };
  /** A page on this site to go to (from cd). */
  navigate?: string;
};

/** "/projects/carinfo" -> "~/projects/carinfo", as a prompt shows it. */
export function promptPath(pathname: string): string {
  const clean = pathname.replace(/\/+$/, "");
  return clean ? `~${clean}` : "~";
}

/** The projects directory was called work/ until December 2026. The old name still resolves. */
const OLD_NAME = /^work(\/|$)/;

/** Where `cd <arg>` goes from `cwd`, or null if there's no such page. */
export function resolveCd(cwd: string, arg: string): string | null {
  const here = cwd.replace(/\/+$/, "") || "/";
  let target = arg.trim().toLowerCase();
  if (!target || target === "~" || target === "/" || target === "~/") return "/";
  if (target === ".") return here;
  target = target.replace(/^~?\//, "").replace(/\/+$/, "").replace(/\.md$/, "");
  // Each .. steps up from here: ../mizan is beside a project, ../bug-log beside projects/.
  if (target.startsWith("..")) {
    const at = here.split("/").filter(Boolean);
    for (const part of target.split("/")) {
      if (part === "..") at.pop();
      else at.push(part);
    }
    if (at.length === 0) return "/";
    target = at.join("/");
  }
  target = target.replace(OLD_NAME, "projects$1");
  if (target === "bug.log") target = "bug-log";
  if (["projects", "experience", "resume", "bug-log"].includes(target)) return `/${target}`;
  const id = target.replace(/^projects\//, "");
  if (getProject(id)) return `/projects/${id}`;
  return null;
}

const CD_TARGETS = ["projects/", "experience/", "bug-log/", "resume", "..", "~", ...projectIds];

function tree(): string {
  const rows = projects.map((p, i) => `│   ${i === projects.length - 1 ? "└──" : "├──"} ${p.id}`);
  return ["~", "├── projects/", ...rows, "├── experience/", "├── bug-log/", "└── resume.md", "", `3 directories, ${projects.length + 1} files`].join("\n");
}

function uptime(now: Date): string {
  const [y, m] = site.education.start.split("-").map(Number);
  const days = Math.floor((now.getTime() - new Date(y, m - 1, 1).getTime()) / 86_400_000);
  const years = Math.floor(days / 365);
  const weeks = Math.floor((days % 365) / 7);
  const coops = countTerms("co-op");
  const clock = now.toTimeString().slice(0, 8);
  return [
    `${clock} up ${years} years, ${weeks} weeks (since ${new Date(y, m - 1).toLocaleString("en", { month: "short" }).toLowerCase()} ${y} at guelph)`,
    `load average: ${projects.length} projects, ${coops} co-ops, ${teachingStats[0].value} courses taught`,
  ].join("\n");
}

function cowsay(text: string): string {
  const words = text.split(/\s+/).filter(Boolean);
  const rows: string[] = [];
  for (const word of words) {
    const last = rows[rows.length - 1];
    if (last !== undefined && (last + " " + word).length <= 30) rows[rows.length - 1] = `${last} ${word}`;
    else rows.push(word.slice(0, 30));
  }
  const width = Math.max(...rows.map((r) => r.length));
  const body =
    rows.length === 1
      ? [`< ${rows[0]} >`]
      : rows.map((r, i) => {
          const [l, rr] = i === 0 ? ["/", "\\"] : i === rows.length - 1 ? ["\\", "/"] : ["|", "|"];
          return `${l} ${r.padEnd(width)} ${rr}`;
        });
  return [
    ` ${"_".repeat(width + 2)}`,
    ...body,
    ` ${"-".repeat(width + 2)}`,
    "        \\   ^__^",
    "         \\  (oo)\\_______",
    "            (__)\\       )\\/\\",
    "                ||----w |",
    "                ||     ||",
  ].join("\n");
}

/** Long listing for `ls -l`: team projects are in the "team" group. */
function longListing(path: string): string {
  const row = (perm: string, group: string, when: string, name: string) =>
    `${perm}  aly  ${group.padEnd(5)}  ${when.padEnd(5)}  ${name}`;
  if (path === "projects") {
    return [
      `total ${projects.length}`,
      ...projects.map((p) => row("drwxr-xr-x", p.role === "team" ? "team" : "staff", (p.year ?? "").replace(/–$/, ""), `${p.id}/`)),
    ].join("\n");
  }
  return [
    "total 7",
    row("drwxr-xr-x", "staff", "", "."),
    row("-rw-r--r--", "staff", "", ".plan"),
    row("drwxr-xr-x", "staff", "", "projects/"),
    row("drwxr-xr-x", "staff", "", "experience/"),
    row("drwxr-xr-x", "staff", "", "bug-log/"),
    row("-rw-r--r--", "staff", "", "resume.md"),
    row("-rw-r--r--", "staff", "", "contact"),
  ].join("\n");
}

/** `cat .plan`, the old finger(1) status file: what I'm doing now. */
function plan(): string {
  const now = timeline.filter((t) => t.current).map((t) => `${t.role.toLowerCase()}, ${t.org}`);
  return [`Plan:`, ...now.map((n) => `  now: ${n}.`), `  reach me: ${site.email}`].join("\n");
}

/** `diff a b`: two projects' stacks, shared lines unmarked. */
function diffProjects(a: string, b: string): string | null {
  const left = getProject(a);
  const right = getProject(b);
  if (!left || !right) return null;
  const all = [...new Set([...left.stack, ...right.stack])];
  const head = (p: typeof left, mark: string) =>
    `${mark} ${[p.id, p.year, p.role === "team" ? "team" : "solo"].filter(Boolean).join("  ")}`;
  return [
    head(left, "---"),
    head(right, "+++"),
    ...all.map((t) => (left.stack.includes(t) && right.stack.includes(t) ? `  ${t}` : left.stack.includes(t) ? `- ${t}` : `+ ${t}`)),
  ].join("\n");
}

/** What `a | b | c` does to the text coming in: a few classic filters. */
function applyFilter(text: string, stage: string): { text: string } | { error: string } {
  const [name, ...args] = stage.trim().split(/\s+/);
  const lines = text.split("\n");
  const count = (fallback: number) => {
    const n = args.find((a) => /^-?\d+$/.test(a)) ?? (args[0] === "-n" ? args[1] : undefined);
    const parsed = Math.abs(parseInt(n ?? "", 10));
    return Number.isFinite(parsed) && parsed > 0 ? parsed : fallback;
  };
  switch (name?.toLowerCase()) {
    case "grep": {
      const flags = args.filter((a) => a.startsWith("-")).join("");
      const term = args.filter((a) => !a.startsWith("-")).join(" ").replace(/^["']|["']$/g, "").toLowerCase();
      if (!term) return { error: "usage: ... | grep [-v] [-c] <text>" };
      const hits = lines.filter((l) => l.toLowerCase().includes(term) !== flags.includes("v"));
      return { text: flags.includes("c") ? String(hits.length) : hits.join("\n") };
    }
    case "head":
      return { text: lines.slice(0, count(10)).join("\n") };
    case "tail":
      return { text: lines.slice(-count(10)).join("\n") };
    case "wc": {
      const nonEmpty = text ? lines.length : 0;
      if (args.includes("-l")) return { text: String(nonEmpty) };
      const words = text.split(/\s+/).filter(Boolean).length;
      return { text: `${String(nonEmpty).padStart(7)} ${String(words).padStart(7)} ${String(text.length).padStart(7)}` };
    }
    case "sort":
      return { text: [...lines].sort((x, y) => x.localeCompare(y) * (args.includes("-r") ? -1 : 1)).join("\n") };
    case "uniq":
      return { text: lines.filter((l, i) => l !== lines[i - 1]).join("\n") };
    case "cowsay":
      return { text: cowsay(text.replace(/\s+/g, " ").trim() || "hire aly") };
    case "less":
    case "more":
    case "cat":
      return { text };
    default:
      return { error: `${name}: can't be used in a pipe here. try grep, head, tail, wc, sort, uniq, or cowsay.` };
  }
}

function normalizeProjectArg(arg: string): string {
  return arg.toLowerCase().replace(/\.(case|md)$/, "").trim();
}

export function getCompletion(input: string): string | null {
  const trimmed = input.trimStart();
  const parts = trimmed.split(/\s+/);
  const endsWithSpace = input.endsWith(" ");

  if (parts.length === 0 || (parts.length === 1 && !endsWithSpace)) {
    const prefix = (parts[0] ?? "").toLowerCase();
    const matches = COMMANDS.filter((c) => c.startsWith(prefix));
    if (matches.length === 1) return matches[0] + " ";
    return null;
  }

  const cmd = parts[0].toLowerCase();
  const last = parts[parts.length - 1]?.toLowerCase() ?? "";

  if ((cmd === "cat" || cmd === "open" || cmd === "ping") && parts.length >= 2 && !endsWithSpace) {
    const names = cmd === "cat" ? [...projectIds, "resume", ".plan"] : projectIds;
    const matches = names.filter((id) => id.startsWith(last));
    if (matches.length === 1) {
      return parts.slice(0, -1).join(" ") + " " + matches[0];
    }
  }

  if (cmd === "cd" && parts.length >= 2 && !endsWithSpace) {
    const matches = CD_TARGETS.filter((t) => t.startsWith(last) && t !== last);
    if (matches.length === 1) return `cd ${matches[0]}`;
  }

  if (cmd === "ls" && parts.length >= 2 && !endsWithSpace) {
    const path = parts.slice(1).join(" ").toLowerCase();
    if (!path) return null;
    const candidates = [
      "projects/",
      "experience/",
      "contact/",
      ...projectIds.map((id) => `projects/${id}`),
    ];
    const matches = candidates.filter(
      (c) => c.startsWith(path) && c !== path
    );
    if (matches.length === 1) return `ls ${matches[0]}`;
  }

  if (cmd === "git" && parts[1]?.startsWith("l")) {
    return "git log";
  }

  return null;
}

/** Shell-style suggestion for what's typed so far: your history first. */
export function getSuggestion(input: string, history: string[]): string {
  if (!input.trim()) return "";
  const pool = [...history].reverse().concat(SUGGESTIONS);
  const hit = pool.find((c) => c.startsWith(input) && c !== input);
  return hit ? hit.slice(input.length) : "";
}

export function executeCommand(
  state: ShellState,
  input: string,
  cwd = "/"
): ExecuteResult {
  const trimmed = input.trim();
  if (!trimmed) return { lines: [], state };

  const newHistory = [...state.history, trimmed];
  const lines: ShellLine[] = [{ type: "input", text: trimmed, cwd }];

  // a | b | c: run the first command for its text, then filter it.
  if (trimmed.includes("|")) {
    const [first, ...stages] = trimmed.split("|");
    const inner = executeCommand({ history: [] }, first, cwd).lines.filter(
      (l): l is Extract<ShellLine, { type: "output" }> => l.type === "output"
    );
    const failed = inner.find((l) => l.variant === "error");
    if (failed || !first.trim()) {
      lines.push(failed ?? { type: "output", text: "syntax error near unexpected token '|'", variant: "error" });
      return { lines, state: { history: newHistory } };
    }
    let text = inner.map((l) => l.text).join("\n");
    // Like real ls, one name per line when the output goes to a pipe.
    if (/^\s*ls\b/.test(first) && !text.includes("\n")) text = text.split(/\s{2,}/).join("\n");
    for (const stage of stages) {
      const out = applyFilter(text, stage);
      if ("error" in out) {
        lines.push({ type: "output", text: out.error, variant: "error" });
        return { lines, state: { history: newHistory } };
      }
      text = out.text;
    }
    lines.push({ type: "output", text: text || "(no output)", variant: text ? undefined : "dim" });
    return { lines, state: { history: newHistory } };
  }

  const parts = trimmed.split(/\s+/);
  const cmd = parts[0].toLowerCase();
  const arg = parts.slice(1).join(" ");

  switch (cmd) {
    case "help":
      lines.push({ type: "output", text: commandOutputs.help });
      break;

    case "whoami":
      lines.push({ type: "output", text: commandOutputs.whoami });
      break;

    case "ls": {
      const named = parts.slice(1).filter((p) => !p.startsWith("-")).join(" ");
      const long = parts.slice(1).some((p) => /^-\w*l/.test(p));
      let path = named.toLowerCase().replace(/^(?:~?\/|\.\.\/)/, "").replace(/\/$/, "").replace(OLD_NAME, "projects$1");
      if (!path && cwd.startsWith("/projects")) path = "projects";
      if (long && (!path || path === "projects")) {
        lines.push({ type: "output", text: longListing(path) });
      } else if (!path) {
        lines.push({ type: "output", text: commandOutputs.ls });
      } else if (path === "projects") {
        lines.push({ type: "output", text: projectIds.join("  ") });
      } else if (path === "experience") {
        lines.push({ type: "output", text: commandOutputs.lsExperience });
      } else if (path === "contact") {
        lines.push({ type: "output", text: commandOutputs.lsContact });
      } else if (path === "bug-log") {
        lines.push({ type: "output", text: "bugs i found in my own projects, written up. (try 'cd bug-log')" });
      } else if (path.startsWith("projects/")) {
        const id = normalizeProjectArg(path.replace("projects/", ""));
        if (getProject(id)) {
          lines.push({
            type: "output",
            text: `${commandOutputs.lsProjectFields}   (try 'cat ${id}')`,
          });
        } else {
          lines.push({
            type: "output",
            text: `ls: cannot access '${arg}': No such file or directory`,
            variant: "error",
          });
        }
      } else {
        lines.push({
          type: "output",
          text: `ls: cannot access '${arg}': No such file or directory`,
          variant: "error",
        });
      }
      break;
    }

    case "cat": {
      if (!arg) {
        lines.push({
          type: "output",
          text: "cat: missing operand. try 'cat bystander'.",
          variant: "error",
        });
        break;
      }
      const id = normalizeProjectArg(arg);
      if (id === ".plan" || id === "~/.plan") {
        lines.push({ type: "output", text: plan() });
        break;
      }
      if (id === "resume" || id === "resume.md") {
        lines.push({ type: "output", text: commandOutputs.resume });
        break;
      }
      const project = getProject(id);
      if (project) {
        lines.push({ type: "output", text: project.catOutput });
      } else {
        lines.push({
          type: "output",
          text: `cat: ${arg}: No such file`,
          variant: "error",
        });
      }
      break;
    }

    case "git":
      if (parts[1] === "log") {
        lines.push({ type: "output", text: commandOutputs.gitLog });
      } else {
        lines.push({
          type: "output",
          text: `git: '${parts[1] ?? ""}' is not a git command. See 'git log'.`,
          variant: "error",
        });
      }
      break;

    case "open": {
      if (!arg) {
        lines.push({
          type: "output",
          text: "open: missing operand. try 'open bystander'.",
          variant: "error",
        });
        break;
      }
      const id = normalizeProjectArg(arg);
      const project = getProject(id);
      if (!project) {
        lines.push({
          type: "output",
          text: "no such project. try 'ls'.",
          variant: "error",
        });
        break;
      }
      if (!project.openUrl) {
        lines.push({
          type: "output",
          text: `${project.id}: no public link available.`,
          variant: "dim",
        });
        break;
      }
      lines.push({
        type: "output",
        text: `opening ${project.openUrl}`,
        variant: "dim",
      });
      return {
        lines,
        state: { history: newHistory },
        openUrl: project.openUrl,
      };
    }

    case "theme": {
      const choice = parts[1]?.toLowerCase();
      if (choice === "dark" || choice === "light" || choice === "system") {
        lines.push({ type: "output", text: `theme: ${choice}`, variant: "dim" });
        return { lines, state: { history: newHistory }, theme: choice };
      }
      if (choice === "green" || choice === "amber") {
        lines.push({
          type: "output",
          text: `theme: ${choice} phosphor. 'theme system' to go back.`,
          variant: "dim",
        });
        return { lines, state: { history: newHistory }, theme: choice };
      }
      lines.push({
        type: "output",
        text: "usage: theme dark | light | system | green | amber",
        variant: "error",
      });
      break;
    }

    case "grep": {
      const term = arg.toLowerCase().replace(/^["']|["']$/g, "").trim();
      if (!term) {
        lines.push({ type: "output", text: "usage: grep <tech>   e.g. grep react", variant: "error" });
        break;
      }
      const hits = projects.filter((p) =>
        [p.title, p.tagline, ...p.stack].some((field) => field.toLowerCase().includes(term))
      );
      if (hits.length === 0) {
        lines.push({ type: "output", text: `grep: no project mentions "${term}"`, variant: "dim" });
        break;
      }
      const width = Math.max(...hits.map((p) => p.id.length)) + 2;
      lines.push({
        type: "output",
        text: [
          `${hits.length} project${hits.length === 1 ? "" : "s"} mention "${term}":`,
          "",
          ...hits.map((p) => `  ${p.id.padEnd(width)}${p.stack.join(", ").toLowerCase()}`),
          "",
          hits.some((p) => p.role === "team")
            ? "team projects list only the parts i built. try 'cat <name>'."
            : "try 'cat <name>'.",
        ].join("\n"),
      });
      break;
    }

    case "ping": {
      if (!arg) {
        lines.push({ type: "output", text: "usage: ping <name>   e.g. ping carinfo", variant: "error" });
        break;
      }
      const project = getProject(normalizeProjectArg(arg));
      if (!project) {
        lines.push({ type: "output", text: `ping: ${arg}: unknown project. try 'ls projects'.`, variant: "error" });
        break;
      }
      const url = liveUrl(project);
      if (!url) {
        lines.push({
          type: "output",
          text: `ping: ${project.id} was a hackathon demo. there's no live server to ping.`,
          variant: "dim",
        });
        break;
      }
      lines.push({ type: "output", text: `PING ${new URL(url).host}`, variant: "dim" });
      return { lines, state: { history: newHistory }, ping: { id: project.id, url } };
    }

    case "diff": {
      const [a, b] = parts.slice(1).map(normalizeProjectArg);
      const out = a && b ? diffProjects(a, b) : null;
      lines.push(
        out
          ? { type: "output", text: out, diff: true }
          : { type: "output", text: `usage: diff <project> <project>   e.g. diff carinfo mizan`, variant: "error" }
      );
      break;
    }

    case "ssh":
      lines.push({
        type: "output",
        text: `ssh: connect to host ${arg || "aly"} port 22: Connection refused\n(it's a static site. try 'mail' instead.)`,
        variant: "dim",
      });
      break;

    case "cd": {
      const target = resolveCd(cwd, arg);
      if (!target) {
        lines.push({ type: "output", text: `cd: no such file or directory: ${arg}. try 'tree'.`, variant: "error" });
        break;
      }
      if (target === (cwd.replace(/\/+$/, "") || "/")) break;
      return { lines, state: { history: newHistory }, navigate: target };
    }

    case "pwd":
      lines.push({ type: "output", text: `/home/aly${cwd === "/" ? "" : cwd.replace(/\/+$/, "")}` });
      break;

    case "tree":
      lines.push({ type: "output", text: tree() });
      break;

    case "uptime":
      lines.push({ type: "output", text: uptime(new Date()) });
      break;

    case "date":
      lines.push({ type: "output", text: new Date().toString().replace(/ \(.*\)$/, "") });
      break;

    case "echo":
      lines.push({ type: "output", text: arg.replace(/^["']|["']$/g, "") || "\u00a0" });
      break;

    case "fortune": {
      const pick = principles[Math.floor(Math.random() * principles.length)];
      lines.push({ type: "output", text: `${pick.rule}\n  -- ${pick.proof}\n\n(see 'cat ${pick.project}')` });
      break;
    }

    case "cowsay":
      lines.push({ type: "output", text: cowsay(arg.replace(/^["']|["']$/g, "") || "hire aly") });
      break;

    case "mail":
      lines.push({ type: "output", text: `to: ${site.email}\nopening your mail client.`, variant: "dim" });
      return { lines, state: { history: newHistory }, mailto: `mailto:${site.email}` };

    case "vim":
    case "vi":
    case "nano":
    case "emacs":
      lines.push({
        type: "output",
        text: `${cmd}: this shell is read-only. (and you'd never get out of ${cmd === "vim" || cmd === "vi" ? "vim" : "it"}.)\ntry 'cat resume' instead.`,
        variant: "dim",
      });
      break;

    case "rm":
      lines.push({ type: "output", text: trimmed.includes("-rf") ? commandOutputs.sudoRmRf : "rm: permission denied. it's a portfolio.", variant: "dim" });
      break;

    case "neofetch":
      lines.push({ type: "output", text: commandOutputs.neofetch });
      break;

    case "man":
      if (parts[1]?.toLowerCase() === "aly") {
        lines.push({ type: "output", text: commandOutputs.manAly });
      } else {
        lines.push({
          type: "output",
          text: parts[1] ? `No manual entry for ${parts[1]}. try 'man aly'.` : "What manual page do you want? try 'man aly'.",
          variant: "error",
        });
      }
      break;

    case "history":
      lines.push({
        type: "output",
        text: newHistory.map((h, i) => `${String(i + 1).padStart(4)}  ${h}`).join("\n"),
      });
      break;

    case "clear":
      return {
        lines: [{ type: "system", text: "__CLEAR__" }],
        state: { history: newHistory },
      };

    case "exit":
      lines.push({ type: "system", text: "__CLOSE__" });
      break;

    case "sudo":
      if (trimmed.toLowerCase().includes("rm -rf")) {
        lines.push({ type: "output", text: commandOutputs.sudoRmRf });
      } else if (/^sudo\s+hire(\s+aly)?$/i.test(trimmed)) {
        lines.push({ type: "output", text: commandOutputs.sudoHire });
        return {
          lines,
          state: { history: newHistory },
          mailto: `mailto:${site.email}?subject=${encodeURIComponent("Hello from your portfolio")}`,
        };
      } else {
        lines.push({
          type: "output",
          text: `command not found: ${cmd}. try 'help'.`,
          variant: "error",
        });
      }
      break;

    default:
      lines.push({
        type: "output",
        text: `command not found: ${cmd}. try 'help'.`,
        variant: "error",
      });
  }

  return { lines, state: { history: newHistory } };
}
