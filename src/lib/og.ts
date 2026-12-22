import { countTerms, highlights, leadership, projects, site, timeline } from "./data";

/** One link-preview card per page. Base.astro picks the card by URL path. */
export type OgCard = {
  slug: string;
  path: string;
  command: string;
  title: string;
  subtitle: string;
  /** A short mono line under the subtitle that must not wrap. */
  detail?: string;
  nodes?: { label: string; owned: boolean; key?: boolean }[];
  chips?: string[];
  stats?: { value: string; label: string }[];
  /** Project whose screenshot sits on the right, if it has one. */
  shot?: string;
};

const count = (lane: string) => timeline.filter((t) => t.lane === lane).length;

export const ogCards: OgCard[] = [
  {
    slug: "home",
    path: "/",
    command: "whoami",
    title: site.name,
    subtitle: `${site.roleLine}.`,
    detail: `${site.school} · ${site.location}`,
    stats: highlights.map((h) => ({ value: h.value.toLocaleString("en-US") + (h.suffix ?? ""), label: h.label })),
  },
  {
    slug: "projects",
    path: "/projects",
    command: "ls projects/",
    title: "Projects",
    subtitle: "Each project: the problem, the constraints, the decisions, and what they cost.",
    chips: projects.map((p) => p.title),
  },
  {
    slug: "experience",
    path: "/experience",
    command: "git log",
    title: "Experience",
    subtitle: "Co-op terms, teaching at Guelph, and leadership.",
    chips: [
      `${countTerms("co-op")} co-op terms`,
      `${count("teaching")} TA appointments`,
      `${leadership.length} leadership roles`,
    ],
  },
  {
    slug: "resume",
    path: "/resume",
    command: "cat resume.md",
    title: "Resume",
    subtitle: `${site.school}.`,
    chips: [`${countTerms("co-op")} co-op terms`, "3 courses taught", `${projects.length} projects`],
  },
  ...projects.map((p) => ({
    slug: `projects-${p.id}`,
    path: `/projects/${p.id}`,
    command: `cat ${p.id}`,
    title: p.title,
    subtitle: p.tagline,
    nodes: p.diagram.flow,
    shot: p.id,
  })),
];

/** bug.log's own card, and one per post. Posts live in the content collection, not in data.ts. */
export const bugLogCard: OgCard = {
  slug: "bug-log",
  path: "/bug-log",
  command: "ls bug-log/",
  title: "bug.log",
  subtitle: "Bugs I found in my own projects, and how I found them.",
};

export const postCard = (post: { id: string; data: { title: string; summary: string; project: string } }): OgCard => ({
  slug: `bug-log-${post.id}`,
  path: `/bug-log/${post.id}`,
  command: "cat bug.log",
  title: post.data.title,
  subtitle: post.data.summary,
  chips: projects.filter((p) => p.id === post.data.project).map((p) => p.title),
});

/** The card for a path, falling back to the home card. */
export function ogCardFor(pathname: string): OgCard {
  const path = pathname.replace(/\/$/, "") || "/";
  return ogCards.find((c) => c.path === path) ?? ogCards[0];
}
