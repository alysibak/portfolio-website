import type { ImageMetadata } from "astro";
import bystanderHome from "../assets/shots/bystander-home.webp";
import carinfoPage from "../assets/shots/carinfo-page.webp";
import mizanPage from "../assets/shots/mizan-page.webp";
import neighbourhoodPage from "../assets/shots/neighbourhood-page.webp";
import timevaultPage from "../assets/shots/timevault-page.webp";
import carinfoHome from "../assets/shots/carinfo-home.webp";
import carinfoCar from "../assets/shots/carinfo-car.webp";
import mizanHome from "../assets/shots/mizan-home.webp";
import mizanUrdu from "../assets/shots/mizan-urdu.webp";
import neighbourhoodHome from "../assets/shots/neighbourhood-home.webp";
import neighbourhoodRankings from "../assets/shots/neighbourhood-rankings.webp";
import neighbourhoodSort from "../assets/shots/neighbourhood-sort.webp";
import timevaultTrends from "../assets/shots/timevault-trends.webp";
import timevaultModels from "../assets/shots/timevault-models.webp";

// Screenshots of each project, taken from the real apps running locally on
// their seeded or public data. Kept apart from data.ts so the shell and search,
// which import data.ts, don't pull in images.

export interface Shot {
  src: ImageMetadata;
  /** Short tab label. */
  label: string;
  /** The page's path, shown in the window's address bar. */
  path: string;
  alt: string;
}

export interface ProjectShots {
  shots: Shot[];
  /** The file in src/assets/shots/ used in link previews (the first shot). */
  preview: string;
  /**
   * The first shot's page, or a long stretch of it, in one tall picture. The
   * projects list scrolls through it. Left out when the app fits on one screen.
   */
  page?: ImageMetadata;
  /** Said under the screenshots when they show someone else's work. */
  note?: string;
}

export const projectShots: Record<string, ProjectShots> = {
  carinfo: {
    preview: "carinfo-home.webp",
    page: carinfoPage,
    shots: [
      {
        src: carinfoHome,
        label: "home",
        path: "/",
        alt: "CarInfo home page, black with a green accent: the headline Compare cars with facts you can check, a search box, and a card for the 2026 Toyota RAV4.",
      },
      {
        src: carinfoCar,
        label: "car page",
        path: "/car/toyota-rav4-2020-rav4-automatic-s8",
        alt: "CarInfo page for the 2020 Toyota RAV4: fuel use, fuel cost a year, crash rating, complaints, power and recalls, each labelled with its source such as EPA, NHTSA or Transport Canada, or marked as an estimate.",
      },
    ],
  },
  "neighbourhood-today": {
    preview: "neighbourhood-home.webp",
    page: neighbourhoodPage,
    shots: [
      {
        src: neighbourhoodHome,
        label: "home",
        path: "/",
        alt: "Neighbourhood Today home page, laid out like a newspaper: the headline What's happening on your street? above one search box for an address, a bin item or a problem.",
      },
      {
        src: neighbourhoodRankings,
        label: "rankings",
        path: "/rankings",
        alt: "Neighbourhood Today rankings: a map of Toronto's 158 neighbourhoods shaded by median household income, above a ranked table.",
      },
      {
        src: neighbourhoodSort,
        label: "which bin",
        path: "/sort",
        alt: "Neighbourhood Today bin lookup for pizza box: food-soiled boxes go in the Green Bin and clean ones in the Blue Bin, with the City sources listed below.",
      },
    ],
  },
  mizan: {
    preview: "mizan-home.webp",
    page: mizanPage,
    shots: [
      {
        src: mizanHome,
        label: "home",
        path: "/",
        alt: "Mizan home page: How much zakat do I owe?, a start button, and a balance scale weighing example savings against the nisab.",
      },
      {
        src: mizanUrdu,
        label: "urdu",
        path: "/ur",
        alt: "The same Mizan home page in Urdu, mirrored to read right to left and set in Nastaliq script.",
      },
    ],
  },
  bystander: {
    preview: "bystander-home.webp",
    shots: [
      {
        src: bystanderHome,
        label: "home",
        path: "/",
        alt: "Bystander home screen: the logo, the line AI emergency handoff in seconds, and one large red button, Start Emergency Analysis.",
      },
    ],
  },
  timevault: {
    preview: "timevault-trends.webp",
    page: timevaultPage,
    shots: [
      {
        src: timevaultTrends,
        label: "trends",
        path: "/overview",
        alt: "TimeVault bar chart of the most common WWI courts martial offences, led by absence without leave.",
      },
      {
        src: timevaultModels,
        label: "models",
        path: "/advanced",
        alt: "TimeVault machine learning page offering decision tree, logistic regression, and naive Bayes analyses.",
      },
    ],
    note: "Screens from the web client my teammates built. The data behind them comes through the Flask API I built.",
  },
};
