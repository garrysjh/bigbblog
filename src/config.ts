import type { Site, SocialObjects } from "./types";

export const SITE: Site = {
  website: "https://garryshi.com",
  author: "Garry Shi",
  desc: "Notes and essays by Garry Shi on applied AI, agentic workflows in organizations, fintech systems, and software engineering.",
  title: "Garry Shi",
  ogImage: "og.png",
  lightAndDarkMode: true,
  postPerPage: 20,
  scheduledPostMargin: 15 * 60 * 1000, // 15 minutes
};

export const LOCALE = {
  lang: "en", // html lang code. Set this empty and default will be "en"
  langTag: ["en-SG"], // BCP 47 Language Tags. Set this empty [] to use the environment default
} as const;

export const LOGO_IMAGE = {
  enable: false,
  svg: true,
  width: 216,
  height: 46,
};

export const ANALYTICS = {
  umamiWebsiteId:
    import.meta.env.PUBLIC_UMAMI_WEBSITE_ID ||
    "9ce14b0f-1641-4bbc-a29e-db58541d43fe",
  umamiScriptUrl: "https://cloud.umami.is/script.js",
  domains: "garryshi.com,www.garryshi.com",
} as const;

export const SOCIALS: SocialObjects = [
  {
    name: "Github",
    href: "https://github.com/garrysjh",
    linkTitle: ` ${SITE.title} on Github`,
    active: true,
  },
  {
    name: "LinkedIn",
    href: "https://www.linkedin.com/in/garryshi/",
    linkTitle: `${SITE.title} on LinkedIn`,
    active: true,
  },
  {
    name: "Mail",
    href: "mailto:garryshi@gmail.com",
    linkTitle: `Send an email to ${SITE.title}`,
    active: true,
  },
];
