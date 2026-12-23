/**
 * Every external URL the site may link to. The content check fails on any URL
 * not listed here; the link checker (npm run links) makes sure each one works.
 */
export const ALLOWED_URLS = [
  "https://alysibak.vercel.app",
  "https://github.com/alysibak",
  "https://www.linkedin.com/in/aly-sibak-721b85252",
  "https://carinfo-client.vercel.app",
  "https://github.com/alysibak/carinfo",
  "https://311-psi.vercel.app",
  // Deep links under "Try it" on the Neighbourhood Today page.
  "https://311-psi.vercel.app/sort",
  "https://311-psi.vercel.app/fix",
  "https://311-psi.vercel.app/build",
  "https://311-psi.vercel.app/explore",
  "https://timevault-web.onrender.com",
  "https://github.com/alysibak/TimeVault",
  "https://devpost.com/software/bystander",
  "https://github.com/hackcanada2026-aaaa/bystander",
  "https://mizan-sandy-eight.vercel.app",
  "https://github.com/alysibak/mizan",
  "https://github.com/alysibak/ePortfolio",
  "https://github.com/alysibak/DiscussionBoard",
  "https://github.com/alysibak/GraphTraversal-ShortestPath",
  "https://github.com/alysibak/ExpressionParser-HeapSort",
  // Code excerpts on project pages link to the exact file.
  "https://github.com/alysibak/carinfo/blob/main/server/scripts/audit-valuation-integrity.mjs",
  "https://github.com/alysibak/carinfo/blob/main/server/scripts/validate-data.ts",
  "https://github.com/alysibak/timevault/blob/main/src/backend/signin/signin.py",
  "https://github.com/alysibak/mizan/blob/master/src/app/api/assets/%5Bid%5D/route.ts",
  "https://github.com/alysibak/mizan/blob/master/src/lib/google.ts",
];
