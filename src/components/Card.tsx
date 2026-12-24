import { slugifyStr } from "@utils/slugify";
import Datetime from "./Datetime";
import type { CollectionEntry } from "astro:content";

export interface Props {
  href?: string;
  frontmatter: CollectionEntry<"blog">["data"];
  secHeading?: boolean;
  readingTime?: string;
}

export default function Card({
  href,
  frontmatter,
  secHeading = true,
  readingTime,
}: Props) {
  const { title, pubDatetime, modDatetime, description } = frontmatter;

  const headerProps = {
    style: { viewTransitionName: slugifyStr(title) },
    className:
      "text-xl font-semibold tracking-tight hover:underline decoration-1 underline-offset-4",
  };

  return (
    <li className="my-6">
      <a
        href={href}
        className="inline-block text-skin-accent decoration-1 underline-offset-4 focus-visible:no-underline focus-visible:underline-offset-0"
      >
        {secHeading ? (
          <h2 {...headerProps}>{title}</h2>
        ) : (
          <h3 {...headerProps}>{title}</h3>
        )}
      </a>
      <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
        <Datetime pubDatetime={pubDatetime} modDatetime={modDatetime} />
        {readingTime && (
          <span className="font-mono text-xs opacity-70">{readingTime}</span>
        )}
      </div>
      <p className="mt-1 opacity-90">{description}</p>
    </li>
  );
}
