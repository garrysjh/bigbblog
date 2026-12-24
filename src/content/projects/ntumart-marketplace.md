---
title: "NTUMart — Campus Marketplace Platform"
description: "Cross-platform mobile marketplace built by a 10-member engineering team using Flutter, Java Spring Boot, and MySQL—featuring JWT auth, Google Maps seller proximity, DialogFlow chatbot, and ARCore product previews."
role: "Team Lead (10-person engineering team)"
organization: "Nanyang Technological University (NTU)"
category: "open-source"
status: "shipped"
year: 2023
impact: "Led 10 engineers end-to-end from architecture to deployment for a test cohort of 50 NTU end users."
stack:
  - Flutter
  - Dart
  - Java
  - Spring Boot
  - MySQL
  - JWT
  - Google Maps API
  - ARCore SDK
  - DialogFlow
coverImage: "../../assets/images/projects/ntumart-home-chatbot.png"
coverAlt: "NTUMart Flutter home screen, category filtering, suggested products, and DialogFlow AI chatbot"
repoUrl: "https://github.com/garrysjh/NTUMart"
sandbox: "ntumart"
order: 2
---

## Overview

NTU hall residents frequently buy and sell furniture, textbooks, and electronics at the start and end of each semester through fragmented Telegram chats. NTUMart consolidated campus buying and selling into a verified NTU-only marketplace mobile app with seller location discovery, an in-app assistant, and AR product visualization.

## My Responsibilities

- **Technical Leadership & Delivery:** Led a **10-member team** across Flutter frontend and Java Spring Boot backend tracks, coordinating API contracts, sprint milestones, stakeholder presentations, and deployments to **50 test users**.
- **Third-Party API & Platform Integrations:** Integrated **Google Maps API** for campus seller locations, **JWT authentication** scoped to verified NTU emails, and **ARCore SDK** for camera-based AR product previews backed by stored 3D assets.
- **Backend & Database Architecture:** Designed the Spring Boot REST API and MySQL schema (`DIPSHOP.sql`) with multipart media upload handling and Hibernate entity mappings.

## Architecture & Key Decisions

1. **Flutter + Spring Boot REST split:** Separating the cross-platform Flutter client from a stateless Spring Boot REST API allowed the 10-person team to parallelize mobile UI and backend/database development cleanly against a shared Postman contract.
2. **NTU-email-gated JWT authentication:** Restricting registration to NTU emails with signed JWTs prevented external spoofing and increased buyer/seller trust for in-person campus handoffs.
3. **Modular external integrations:** Isolating Google Maps, DialogFlow, and ARCore behind dedicated client/service wrappers prevented third-party SDK friction from blocking core listing and checkout flows.

## Application UI & Key Features

![NTUMart browse, search, and 4-photo listing creation screens](@assets/images/projects/ntumart-browse-listing.png)
_Product search, category browse, and multi-photo item listing flow in Flutter._

![NTUMart Hall 6 community stories and Level 34 message board](@assets/images/projects/ntumart-community.png)
_Hall-scoped community stories and message board for incoming and outgoing hall residents._

![NTUMart product page with Google Maps seller location and ARCore 3D view](@assets/images/projects/ntumart-product-ar.png)
_Product detail view integrating Google Maps campus pickup location and ARCore 3D object placement._

## Outcomes

- Delivered a complete cross-platform mobile + backend marketplace on schedule and deployed it to a test group of **50 end users**.
- Presented live technical demos and system architecture documentation to faculty stakeholders.
