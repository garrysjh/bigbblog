# garryshi.com

Personal blog and writing archive for [Garry Shi](https://garryshi.com), covering applied AI, agentic workflows in organizations, fintech systems, and software engineering.

Built with [Astro](https://astro.build), Tailwind CSS, and Markdown content collections, deployed statically via GitHub Pages.

## Local Development

```bash
npm install
npm run dev
```

## Scripts

| Command           | Description                                                                    |
| :---------------- | :----------------------------------------------------------------------------- |
| `npm run dev`     | Start local dev server at `localhost:4321`                                     |
| `npm run build`   | Typecheck (`astro check`), build static site, and optimize assets with Jampack |
| `npm run preview` | Preview the production build locally                                           |
| `npm run lint`    | Run ESLint                                                                     |
| `npm run format`  | Format codebase with Prettier                                                  |

## Adding Content

- **New post:** Add a Markdown file to `src/content/blog/` (include `## Table of contents` on long posts to auto-generate a collapsible TOC).
- **New project:** Add a Markdown file to `src/content/projects/` with `title`, `description`, `status` (`active` | `shipped` | `archived`), `year`, `stack`, and optional `liveUrl`, `repoUrl`, `writeupSlug`, and `order`.
