---
title: "Headless E-Commerce Storefront Redesign on Shopify Hydrogen"
domain: "Boutique Fashion E-Commerce · Freelance Client Delivery"
year: 2024
problem: "Standard Shopify Liquid themes restricted custom layout transitions, interactive product storytelling, and fine-grained frontend performance tuning for a design-led retail brand."
architecture: "Custom TypeScript headless storefront built on Shopify Hydrogen v2 and Remix, using @shopify/hydrogen-codegen for typed Storefront GraphQL queries, server-side loaders, and edge SSR on Shopify Oxygen."
tradeoffs: "Accepted higher upfront build and maintenance ownership (rebuilding filtering, cart drawers, and cache headers) in exchange for full React/TypeScript UI control while keeping Shopify's native PCI-compliant checkout."
impact: "Delivered a type-safe, edge-rendered custom storefront decoupled from theme constraints without sacrificing Shopify's merchant admin or checkout reliability."
stack:
  - TypeScript
  - Shopify Hydrogen
  - Remix
  - GraphQL Codegen
  - React
  - Oxygen
  - Vite
relatedPostSlug: "hydrogen-shopify"
order: 3
---

## Problem

A boutique fashion brand wanted custom animations and interactive merchandising flows that clashed with standard Shopify Liquid section schemas. Patching scripts onto an existing theme created fragile CSS overrides and degraded mobile performance.

## Architecture

- **Remix + Hydrogen v2 SSR:** Used server-side loaders (`entry.server.tsx`) to fetch catalog, variant, and cart state at the edge without exposing Storefront API logic on the client.
- **End-to-End GraphQL Type Safety:** Configured `@shopify/hydrogen-codegen` so schema changes in Shopify's Storefront GraphQL API were caught at TypeScript compile time.
- **Edge Deployment on Oxygen:** Deployed on Shopify Oxygen with explicit `CacheLong` / `CacheShort` policies balancing page speed against live inventory accuracy, handing off directly to Shopify's hosted checkout.

## Trade-offs

1. **Headless Hydrogen vs. Liquid theme:** Gave complete creative control and clean TypeScript ergonomics, at the cost of owning standard e-commerce UI states that themes bundle for free.
2. **Oxygen vs. self-hosted Node:** Reduced operational overhead and latency to Shopify APIs, while requiring careful DNS and environment token configuration during cutover.

## Impact

- Shipped a custom, strongly typed headless storefront with edge SSR while keeping day-to-day catalog and order management inside Shopify Admin.
