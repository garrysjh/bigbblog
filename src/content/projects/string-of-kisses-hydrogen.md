---
title: "String of Kisses — Headless Shopify Hydrogen Storefront"
description: "Custom headless e-commerce storefront built in TypeScript with Shopify Hydrogen, Remix, and the Storefront GraphQL API for a Singapore fashion brand (~35k followers, featured in Vogue and The Straits Times)."
role: "Freelance Full-Stack Web Developer"
organization: "String of Kisses"
category: "client"
status: "shipped"
year: 2024
impact: "Delivered custom headless commerce storefront with typed GraphQL codegen and edge SSR on Oxygen for a ~35k-follower brand."
stack:
  - TypeScript
  - Shopify Hydrogen
  - Remix
  - GraphQL
  - React
  - Oxygen
  - Vite
coverImage: "../../assets/images/projects/string-of-kisses-hydrogen.png"
coverAlt: "Shopify Hydrogen headless commerce storefront stack for String of Kisses"
repoUrl: "https://github.com/garrysjh/hydrogen-storefront"
writeupSlug: "hydrogen-shopify"
order: 3
---

## Overview

String of Kisses—a Singapore fashion label with ~35k followers featured in Vogue and The Straits Times—needed more creative and interactive control over their storefront than standard Shopify Liquid templates allowed. I architected and built a custom headless storefront using Shopify Hydrogen and Remix in TypeScript.

## My Responsibilities

- **End-to-End Client Delivery:** Translated brand and creative requirements directly with the client into a custom storefront architecture covering product discovery, cart state, and Shopify checkout handoff.
- **GraphQL API Integration:** Integrated Shopify's **Storefront GraphQL API** using `@shopify/hydrogen-codegen` for end-to-end TypeScript type safety across product, collection, and cart queries.
- **Performance & Edge Deployment:** Configured server-side rendering (SSR), caching, and domain/DNS deployment on Shopify's **Oxygen** edge runtime.

## Architecture & Key Decisions

1. **Hydrogen + Remix over standard Shopify Liquid themes:** Liquid templates constrained custom animations and interactive UI components. Hydrogen provided full React/TypeScript control while retaining Shopify's native cart, inventory, and PCI-compliant checkout infrastructure.
2. **Automated GraphQL Codegen (`@shopify/hydrogen-codegen`):** Generating TypeScript types directly from Storefront API queries caught schema mismatches at build time instead of runtime, reducing integration bugs during rapid frontend iteration.
3. **Oxygen edge hosting:** Deploying directly on Oxygen kept Storefront API latency low and simplified CI/CD and DNS cutover compared to self-hosting a Remix Node server.

## Outcomes

- Shipped a typed, SSR headless commerce storefront backed by Shopify's Storefront GraphQL API and Oxygen edge hosting.
- Documented the technical trade-offs of headless commerce vs. native templates in a [companion write-up](/posts/hydrogen-shopify/).
