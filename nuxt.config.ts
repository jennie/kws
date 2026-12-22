// https://nuxt.com/docs/api/configuration/nuxt-config

// The host the new site is actually served from. Until DNS is repointed,
// www.kwsymphony.com still serves the old Squarespace site, so canonical links,
// the sitemap, and Open Graph image URLs must use the netlify.app subdomain to
// resolve (otherwise social-preview scrapers 404 on the old domain). Not
// derived from Netlify's URL env, which can already be pinned to www.
// AT CUTOVER: set NUXT_SITE_URL=https://www.kwsymphony.com in Netlify and
// redeploy.
const siteUrl = process.env.NUXT_SITE_URL || "https://kwsymphony.netlify.app";

// Only let the real production domain be indexed. @nuxtjs/robots reads this and
// emits Disallow: / + noindex everywhere else. Two conditions, because either
// one alone leaks: NUXT_SITE_URL is set at the site level, so branch deploys and
// deploy previews inherit the www value and would otherwise come up crawlable at
// their own hostname. Netlify sets CONTEXT per deploy; it is undefined locally.
const isProductionDeploy = !process.env.CONTEXT || process.env.CONTEXT === "production";
const indexable = siteUrl.includes("www.kwsymphony.com") && isProductionDeploy;

export default defineNuxtConfig({
  compatibilityDate: "2025-07-15",
  devtools: { enabled: false },

  modules: [
    "@nuxt/ui",
    "@nuxt/image",
    "@netlify/nuxt",
    "@nuxtjs/google-fonts",
    "@nuxtjs/robots",
    "@nuxtjs/sitemap",
    "nuxt-studio",
    "@nuxt/content",
  ],

  css: ["~/assets/css/main.css"],

  // Drives sitemap URLs, canonical links, and the Sitemap: line in robots.txt.
  site: {
    url: siteUrl,
    name: "Kitchener-Waterloo Symphony",
    indexable,
  },

  // Inline the resolved host as a literal (isomorphic, same value on server and
  // client) so seo.ts/schema.ts can build absolute URLs in pure utils, even
  // inside head getter functions where Nuxt composables aren't callable.
  vite: {
    define: { __SITE_URL__: JSON.stringify(siteUrl) },
  },

  // Content is fully static (markdown, rebuilt on Studio edit), so prerender
  // every page to static HTML served from Netlify's CDN instead of rendering
  // on-demand in a function. crawlLinks follows the concert/nav/footer links
  // out from "/" to reach every route.
  nitro: {
    prerender: {
      crawlLinks: true,
      // robots.txt isn't reachable by link-crawling, so name it explicitly to
      // emit it as a static file (with the Sitemap: line the sitemap module
      // injects) rather than leaving it to a request-time function.
      // /lce-entry is staff-only and deliberately unlinked, so crawlLinks can't
      // reach it. Name it explicitly or it never gets emitted.
      // /about/orchestra is only linked from about.md, which the client edits
      // in Studio; a deleted link there would silently drop the route.
      // /community is reachable through the AppNav and AppFooter links, but it
      // is named here anyway: if the page ever loses its last link it stops
      // rendering, drops out of the sitemap, and turns the two
      // /kws-in-the-community redirects below into 404s.
      routes: [
        "/",
        "/robots.txt",
        "/lce-entry",
        "/about/orchestra",
        "/community",
      ],
      // Don't prerender image-transform URLs the crawler finds in <img>/srcset.
      // They're served at request time by the Netlify Image CDN (or IPX in dev),
      // and 404 at build time, which would otherwise fail the prerender.
      ignore: ["/.netlify/images", "/_ipx"],
      // Emit about.html rather than about/index.html. With the subfolder form,
      // /about/ is the real path on disk and Netlify 301s /about to it - while
      // the canonical tag, the sitemap, and every internal link say /about. That
      // put all 15 sitemap URLs on a redirect and pointed each canonical at a
      // URL that doesn't serve. Flat files let Netlify's Pretty URLs serve
      // /about directly, so the whole site agrees on the no-slash form.
      autoSubfolderIndex: false,
    },
  },

  // Provider is auto-detected: IPX in local dev (sharp is available), and the
  // Netlify Image CDN on deploy. Don't hard-set "netlify" or local `nuxt dev`
  // can't transform images.
  image: {},

  // 301 redirects from the old kwsymphony.com (Squarespace) URL structure to
  // the new one, so search ranking and inbound links survive the domain
  // cutover. Source paths are every URL in the old site's sitemap.xml. Nitro
  // matches most-specific first, so the per-concert rules win over the
  // /allconcerts/** catch-all.
  //
  // `prerender: false` on every redirect is required, not tidiness. The Netlify
  // preset writes all of these into _redirects, but a Netlify build also prerenders
  // each redirect route to a static HTML file containing
  // <meta http-equiv="refresh">. Netlify evaluates non-forced _redirects rules
  // *after* static files, so that file wins and the old URL answers 200 with a
  // refresh hint instead of a 301. Only the /allconcerts/** wildcard escaped it,
  // because no static file can exist at an arbitrary path. Opting the routes out
  // of prerendering removes the file and lets the redirect rule run.
  routeRules: {
    // Staff-only LCE entry screen. This emits <meta name="robots"
    // content="noindex, nofollow"> on the page and drops it from sitemap.xml;
    // it does not add a robots.txt Disallow, which is what we want (a Disallow
    // stops crawling but doesn't deindex a URL someone already knows). Access
    // is enforced by the API, not by the URL being unlisted.
    "/lce-entry": { robots: false },
    // Home page sketches for client review: unlinked, kept out of the sitemap,
    // and rendered per request because they read ?option and ?asof.
    "/sketches/**": { robots: false, prerender: false },
    // Top-level pages.
    "/home": { redirect: { to: "/", statusCode: 301 }, prerender: false },
    "/allconcerts": { redirect: { to: "/", statusCode: 301 }, prerender: false },
    "/news": { redirect: { to: "/", statusCode: 301 }, prerender: false },
    "/update": { redirect: { to: "/", statusCode: 301 }, prerender: false },
    "/gemmell-video": { redirect: { to: "/", statusCode: 301 }, prerender: false },
    // Concert slugs that carried into the new season.
    "/allconcerts/beauty-power": { redirect: { to: "/concerts/beauty-and-power", statusCode: 301 }, prerender: false },
    "/allconcerts/folk-dances": { redirect: { to: "/concerts/folk-dances", statusCode: 301 }, prerender: false },
    "/allconcerts/yuletide-pops": { redirect: { to: "/concerts/yuletide-pops", statusCode: 301 }, prerender: false },
    "/allconcerts/solace": { redirect: { to: "/concerts/solace", statusCode: 301 }, prerender: false },
    "/allconcerts/the-journey-home": { redirect: { to: "/concerts/the-journey-home", statusCode: 301 }, prerender: false },
    // Every other (past-season) concert page → the concert listing.
    "/allconcerts/**": { redirect: { to: "/", statusCode: 301 }, prerender: false },
    // About-section content that no longer has its own page.
    "/our-musicians": { redirect: { to: "/about/orchestra", statusCode: 301 }, prerender: false },
    "/board-of-directors-and-staff": { redirect: { to: "/about", statusCode: 301 }, prerender: false },
    "/kws-in-the-community": { redirect: { to: "/community", statusCode: 301 }, prerender: false },
    "/orchestral-musician-school-visits": { redirect: { to: "/community", statusCode: 301 }, prerender: false },
    "/mnbios": { redirect: { to: "/about/orchestra", statusCode: 301 }, prerender: false },
    "/artist-bios": { redirect: { to: "/about", statusCode: 301 }, prerender: false },
    // Jobs/apply (old /jobs is in the legacy sitemap; /apply is a known alias).
    "/jobs": { redirect: { to: "/about/jobs", statusCode: 301 }, prerender: false },
    "/apply": { redirect: { to: "/about/jobs", statusCode: 301 }, prerender: false },
  },

  app: {
    head: {
      htmlAttrs: { lang: "en" },
      link: [
        { rel: "icon", type: "image/svg+xml", href: "/favicon.svg" },
        { rel: "apple-touch-icon", sizes: "180x180", href: "/apple-touch-icon.png" },
      ],
      // Privacy-friendly analytics by Plausible. Production only: the site's
      // domain is baked into the hosted script, so a branch deploy or local
      // preview loading it would report as real traffic. Same gate as indexing.
      // The first inline line keeps `window.plausible()` callable before the
      // script arrives, so the class-based goals never throw.
      script: indexable
        ? [
            { src: "https://plausible.io/js/pa-doXDrDsuK2WHd80WGXTIr.js", async: true },
            {
              innerHTML:
                "window.plausible=window.plausible||function(){(plausible.q=plausible.q||[]).push(arguments)},plausible.init=plausible.init||function(i){plausible.o=i||{}};plausible.init()",
            },
          ]
        : [],
    },
  },

  googleFonts: {
    display: "swap",
    preload: true,
    families: {
      Cabin: [400, 500, 600, 700],
      "EB Garamond": { wght: [400], ital: [700] },
    },
  },

  // Light-only paper palette. Disabling color mode hard-locks the site to
  // light: the `.dark` class is never applied, so Nuxt UI's dark tokens can't
  // surface (e.g. white prose headings) under a system preference or a stored
  // color-mode cookie.
  ui: {
    colorMode: false,
    theme: {
      colors: ["primary", "secondary", "success", "info", "warning", "error", "neutral"],
    },
  },

  // Dev-only Netlify emulation. The site emits no edge functions, and the edge
  // runtime emulator spawns `deno eval --allow-scripts`, which Deno 2.9 rejects,
  // so the dev server restart-loops with it on.
  netlify: {
    edgeFunctions: { enabled: false },
  },

  // nuxt-studio detects the repo from CI env vars (e.g. Netlify) at deploy time;
  // set it explicitly so local production builds also resolve a repository.
  // Branch follows the deploy: Netlify sets BRANCH per context, so a branch
  // deploy's Studio commits to that branch instead of publishing to production.
  // Hardcoding "main" here would override the module's own BRANCH detection.
  studio: {
    repository: {
      provider: "github",
      owner: "jennie",
      repo: "kws",
      branch: process.env.BRANCH || "main",
    },
  },
});
