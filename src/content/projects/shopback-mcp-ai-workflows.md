---
title: "ShopBack Pay — Internal MCP Platform & Applied AI Workflows"
description: "Production Model Context Protocol (MCP) servers deployed on Kubernetes using FastMCP, alongside OpenAI-assisted Zendesk tooling, Meta WhatsApp Business API merchant outreach, and an evaluated campaign-ops AI agent."
role: "Applied AI Management Associate & Commercial KAM"
organization: "ShopBack (ShopBack Pay)"
category: "enterprise"
status: "active"
year: 2026
impact: "~740 hours/month saved via Google Workspace MCP on Kubernetes; 5–6 hrs/week saved for KAMs via evaluated campaign agent; +$15k/month upsell revenue."
stack:
  - Python
  - FastMCP
  - Kubernetes
  - OpenAI API
  - Meta WhatsApp Business API
  - JavaScript
  - Google Apps Script
order: 1
featured: true
---

## Overview

Non-technical operations, marketing, and Key Account Management (KAM) teams at ShopBack Pay relied on manual workflows across Google Workspace, Google Ads, Zendesk, and merchant messaging channels. I designed and shipped a suite of internal AI tools and API integrations that brought LLM-assisted automation into existing operational workflows while maintaining enterprise security boundaries.

> _Note: Architecture details are generalized to respect internal confidentiality; no proprietary code or credentials are included._

## My Responsibilities

- **MCP Platform Engineering:** Built and deployed an internal Google Suite Model Context Protocol (MCP) server on **Kubernetes** using **FastMCP (Python)**, and maintained multiple production MCPs (Google Workspace and Google Ads) balancing least-privilege security with low-friction adoption for non-technical staff.
- **Frontline Support Automation:** Engineered a web-based **OpenAI-integrated bookmarklet** for Zendesk using JavaScript and Google Apps Script, surfacing automated next-step recommendations directly inside L1 support agents' existing ticket flows.
- **Commercial & Merchant Integrations:** Built an internal merchant relationship tool integrated with the **Meta Business Account WhatsApp API** for bulk merchant outreach and upselling, plus an external client-facing web application for KAMs to capture merchant campaign interest.
- **Agent & Eval Ownership:** Built an internal-facing AI agent for KAMs and marketing to plan campaigns, execute repetitive ops tasks, and pull live campaign data from internal servers—backed by structured evaluations to keep tool calls reliable.

## Architecture & Key Decisions

```plaintext
[Non-Technical Teams / AI Clients]
               │
               ▼ (Scoped OAuth / Internal Auth)
┌──────────────────────────────────────────────┐
│  Kubernetes Cluster                          │
│  ├─ FastMCP Server (Google Workspace)        │
│  └─ FastMCP Server (Google Ads)              │
└──────────────┬───────────────────────────────┘
               │
               ▼
[Google Workspace APIs]   [Google Ads API]   [Internal Campaign Services]
```

1. **FastMCP on Kubernetes over ad-hoc local scripts:** Hosting MCP servers centrally on Kubernetes allowed unified credential management, auditability, and zero-setup onboarding for non-technical teams—avoiding the security risk of distributing raw OAuth tokens to employee laptops.
2. **Bookmarklet injection for Zendesk L1 triage:** Rather than waiting on a custom Zendesk Marketplace app review cycle, a lightweight JavaScript + Google Apps Script bookmarklet hooked directly into live Zendesk DOM state, enabling rapid iteration with frontline agents.
3. **Evaluation-driven agent iteration:** Because the KAM campaign agent queried live internal campaign servers and triggered operational workflows, adding an explicit eval suite caught regressions in parameter extraction and tool selection before rolling changes out to the team.

## Outcomes

- **~740 hours/month saved** across internal teams via the Kubernetes-hosted Google Suite MCP server.
- **5–6 hours/week saved** on campaign planning for KAMs and marketing via the internal campaign agent, plus **3 hours/week saved** in merchant back-and-forth via the external campaign-interest web app.
- Supported commercial KAM ownership across **$100k GMV** in high-touch accounts, contributing to **~$15k/month** in upsold ShopBack Pay products and a **~12% reduction** in merchant churn risk.
