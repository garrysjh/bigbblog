import { useState } from "react";
import Card from "@components/Card";
import type { CollectionEntry } from "astro:content";

export interface PostListItem {
  slug: string;
  data: CollectionEntry<"blog">["data"];
  readingTime: string;
}

interface Props {
  items: PostListItem[];
}

const CATEGORIES = [
  "All",
  "Applied AI",
  "Fintech",
  "Architecture",
  "Product",
  "Reflections",
] as const;

type Category = (typeof CATEGORIES)[number];

function matchesCategory(tags: string[], category: Category): boolean {
  if (category === "All") return true;
  const lower = tags.map(t => t.toLowerCase());
  switch (category) {
    case "Applied AI":
      return lower.some(t => ["applied ai", "ai", "agents", "mcp"].includes(t));
    case "Fintech":
      return lower.some(t => ["fintech", "payments"].includes(t));
    case "Architecture":
      return lower.some(t =>
        [
          "architecture",
          "software",
          "frontend",
          "languages",
          "jupyter",
          "kubernetes",
          "java",
        ].includes(t)
      );
    case "Product":
      return lower.some(t => ["ui", "ux", "design", "shadcn"].includes(t));
    case "Reflections":
      return lower.some(t => ["books", "reflection"].includes(t));
  }
}

export default function PostsFilter({ items }: Props) {
  const [active, setActive] = useState<Category>("All");
  const filtered = items.filter(item =>
    matchesCategory(item.data.tags, active)
  );

  return (
    <div>
      <div
        role="tablist"
        aria-label="Filter posts by category"
        className="mb-6 flex flex-wrap gap-2"
      >
        {CATEGORIES.map(category => {
          const isSelected = active === category;
          return (
            <button
              key={category}
              type="button"
              role="tab"
              aria-selected={isSelected}
              onClick={() => setActive(category)}
              className={`border px-2.5 py-1 font-mono text-xs transition-colors ${
                isSelected
                  ? "border-skin-accent bg-skin-accent text-skin-inverted"
                  : "border-skin-line bg-skin-fill text-skin-base hover:border-skin-accent"
              }`}
            >
              {category}
            </button>
          );
        })}
      </div>

      {filtered.length === 0 ? (
        <p className="font-mono text-sm opacity-75">
          No posts in this category yet.
        </p>
      ) : (
        <ul>
          {filtered.map(({ slug, data, readingTime }) => (
            <Card
              key={slug}
              href={`/posts/${slug}/`}
              frontmatter={data}
              readingTime={readingTime}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
