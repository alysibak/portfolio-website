import { defineConfig } from "astro/config";
import react from "@astrojs/react";
import sitemap from "@astrojs/sitemap";
import vercel from "@astrojs/vercel";

export default defineConfig({
  integrations: [
    react(),
    sitemap({ filter: (page) => !page.includes("/og/") }),
  ],
  output: "static",
  // Astro 7 defaults to JSX whitespace rules, which drop the space between an
  // inline element and the text after it ("Aly" + "Sibak" rendered as
  // "AlySibak"). `true` keeps the spacing the templates were written for.
  compressHTML: true,
  markdown: {
    shikiConfig: { themes: { light: "github-light-high-contrast", dark: "github-dark-high-contrast" } },
  },
  adapter: vercel(),
  site: "https://alysibak.vercel.app",
});
