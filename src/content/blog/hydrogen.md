---
author: Garry Shi
pubDatetime: 2024-06-20T17:24:00Z
title: Hydrogen by Shopify
slug: hydrogen-shopify
featured: false
draft: false
tags:
  - software
  - learning
  - frontend
description: Trade-offs from building a custom headless Shopify storefront with Hydrogen, Remix, Storefront GraphQL codegen, and Oxygen.
---

## Introduction

While working on a freelance e-commerce storefront redesign, we had to decide between two paths Shopify offers: customizing a standard Liquid theme, or going headless with [Shopify Hydrogen](https://hydrogen.shopify.dev/), Shopify's React framework built on top of Remix.

## Why Go Headless in the First Place?

The first question we asked was whether a headless storefront was over-engineering. Standard Shopify themes exist for a reason—you get cart, checkout, SEO defaults, and merchant-editable sections out of the box.

The catch is creative and structural control. Once a brand wants custom transitions, non-standard layout behavior, or interactive components that don't fit a theme's section schema, you end up fighting Liquid templates and injecting brittle scripts around the edges. Since this project needed a more bespoke frontend—and doubled as a chance to learn Shopify's modern stack—we committed to Hydrogen despite the longer build time.

![Hydrogen Ad](@assets/images/hydrogen/hydrogen.png)

## Why We Picked Hydrogen Over a Generic Frontend

Once we decided on headless, Hydrogen stood out over rolling a plain Next.js or Vite storefront from scratch:

1. **First-class Storefront GraphQL integration.** Instead of hand-writing fetch wrappers and guessing response shapes, Hydrogen pairs with `@shopify/hydrogen-codegen` to generate TypeScript types directly from our GraphQL queries. Fetching product variants, inventory availability, and cart mutations stayed strongly typed end to end.
2. **Remix loaders and edge SSR.** Hydrogen v2 sits on Remix, using server-side loaders and streaming SSR to keep client-side JavaScript lean. Because we wanted custom animations and interactive UI without tanking Lighthouse scores and organic search visibility, doing data fetching on the server mattered.
3. **Commerce primitives without lock-in.** Hydrogen ships prebuilt commerce utilities and components for product pricing, money formatting, cart state, and checkout handoff. We could inspect and modify the UI directly while still delegating PCI-compliant checkout and inventory management back to Shopify.
4. **Oxygen hosting.** Shopify's Oxygen runtime is tuned specifically for Hydrogen apps, handling edge deployments and environment wiring directly from the Shopify admin.

## What Actually Got Tricky

Going headless isn't free, and a few parts took more time than expected:

- **Thinking in Remix loaders and caching.** Getting storefront cache headers right (so product pages stay fast without serving stale stock counts) required much more care than a standard theme where Shopify handles caching invisibly.
- **DNS and environment setup on Oxygen.** Connecting custom domains, preview environments, and Storefront API tokens took a few rounds of trial and error before deployments felt repeatable.
- **Rebuilding "boring" features.** Things a Shopify theme gives you for free—filtering, pagination edge cases, empty cart states—all become code you now own and maintain.

If a store mainly needs to launch quickly and let non-technical staff tweak every section in Shopify's visual editor, a well-chosen Liquid theme is still the right call. Headless Hydrogen only pays off when custom frontend experience is a core part of the brand.

You can try a simplified interactive version of the Storefront GraphQL + cart flow on the [project page](/projects/shopify-headless-storefront/).
