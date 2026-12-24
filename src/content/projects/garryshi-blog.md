---
title: "garryshi.com — Static Engineering Blog & Interactive Sandboxes"
description: "Personal engineering blog built on Astro 4, MDX, Tailwind CSS, and React Islands—featuring Editorial Serif + Mono typography, build-time Satori OG image generation, and cookie-free Umami Cloud analytics."
role: "Author & Maintainer"
organization: "Personal Project"
category: "open-source"
status: "active"
year: 2026
impact: "Zero-cookie static site on GitHub Pages with ~2 KB ViewTransitions-safe analytics, automated Jampack asset compression, and isolated interactive project sandboxes."
stack:
  - Astro 4
  - MDX
  - TypeScript
  - React Islands
  - Tailwind CSS
  - Satori
  - Umami Cloud
  - GitHub Actions
liveUrl: "https://garryshi.com"
repoUrl: "https://github.com/garrysjh/bigbblog"
order: 5
---

## Overview

`garryshi.com` started as a fork of AstroPaper and was refactored into an editorial-serif technical blog and project showcase tailored for software engineering, applied AI, and fintech writing. Everything compiles to static HTML/CSS/JS via GitHub Actions and deploys to GitHub Pages.

## Privacy-First Visit & Event Tracking via Umami Cloud

Standard analytics setups (like Google Analytics 4) clash with a developer-focused static blog: GA4 ships a heavy script, sets tracking cookies, and gets blocked by a large share of developer ad-blockers. Astro's `<ViewTransitions />` also introduces client-side SPA routing, which breaks naive `DOMContentLoaded`-only pageview counters.

To solve both cleanly, I integrated **Umami Cloud**:

- **Production-only injection (`src/components/Analytics.astro`):** The deferred ~2 KB Umami script (`https://cloud.umami.is/script.js`) is only emitted when `import.meta.env.PROD` is true and scoped via `data-domains="garryshi.com,www.garryshi.com"`, keeping local dev sessions and preview builds out of production metrics.
- **Native `<ViewTransitions />` + geo/time-series tracking:** Umami hooks into the browser History API automatically, capturing client-side route transitions, visitor country/city distribution, and referrers across custom time windows without setting cookies or requiring a consent banner.
- **Declarative conversion events:** High-signal outbound actions use HTML `data-umami-event` attributes (`contact_clicked` on GitHub/LinkedIn/email links and `project_artifact_clicked` on repo/Figma/paper links) with zero extra runtime JavaScript.
- **One-shot island interaction tracking (`src/utils/trackEvent.ts`):** A 90-byte helper wraps `window.umami?.track` and fires `sandbox_interacted` once per visit when a reader interacts with an embedded React Island, failing silently if blocked.

## Architecture & Key Decisions

1. **Local font bundling for build-time OG images:** Replaced build-time font fetches from third-party hosts with local `.ttf` assets under `src/assets/fonts/` so Satori + Resvg OG PNG generation is deterministic and offline-safe in CI.
2. **Scoped React Islands (`client:visible`):** Interactive sandboxes (payment lifecycle flow, settlement fee estimator, and project UI ports) hydrate only when scrolled into view and isolate their native font stacks from the blog's `Source Serif 4` prose typography.
3. **Automated CI verification:** GitHub Actions runs `astro check`, `astro build`, and Jampack asset compression on every push to `master`.
