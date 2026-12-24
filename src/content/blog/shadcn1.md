---
author: Garry Shi
pubDatetime: 2024-03-10T09:19:00Z
title: My Introductory Experience to shadcn-ui
slug: shadcn
featured: false
personal: true
draft: false
tags:
  - shadcn
  - frontend
  - ui
  - software
  - learning
  - libraries

description: First impressions of shadcn/ui — copying Radix + Tailwind components into source code vs. installing a traditional UI library.
---

## Introduction

![shadcn](@assets/images/shadcn.webp)

You can find the official setup guide in the [shadcn/ui documentation](https://ui.shadcn.com/docs/installation).

## What Makes shadcn/ui Different

Unlike traditional component libraries you install as a single npm dependency, shadcn/ui copies component source files directly into your repository. Under the hood, those components wrap Radix UI primitives (which handle accessibility and keyboard behavior) styled with Tailwind CSS.

Running a command like `npx shadcn-ui@latest add accordion` drops the component right into your project so you import it like any other local file:

```tsx
import {
  Accordion,
  AccordionContent,
  AccordionItem,
  AccordionTrigger,
} from "@/components/ui/accordion";
```

Because the code lives in your repo, you can edit markup, classes, or behavior directly without fighting CSS overrides or waiting on upstream library maintainers.

## Trade-offs From a Beginner's Perspective

My first impression of shadcn/ui was mixed in an interesting way. On one hand, it let me assemble clean, accessible React UIs in an hour without building modals, dropdowns, or accordions from scratch.

On the other hand, owning the source code shifts maintenance onto you. With a packaged library like Mantine or MUI, bumping a version updates every component at once. With shadcn/ui, once you copy a component into `components/ui/`, it's your code to maintain and update. For experienced frontend teams that need full design control, that's a clear win. For someone still learning React and CSS fundamentals, it can feel like a lot of generated boilerplate to manage—and it's easy to skip learning how accessible components actually work underneath.

A reasonable middle ground I've seen people recommend—and one I agree with—is to build a few core UI components from scratch at least once so you understand focus traps, keyboard navigation, and state, then reach for tools like shadcn/ui or Radix when your goal is shipping a product quickly.
