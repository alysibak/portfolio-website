// Tailwind runs as a plain PostCSS plugin. This replaces the deprecated
// @astrojs/tailwind integration, which did the same job.
export default {
  plugins: { tailwindcss: {}, autoprefixer: {} },
};
