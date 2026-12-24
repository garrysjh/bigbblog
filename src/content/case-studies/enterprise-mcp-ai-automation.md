---
title: "Enterprise MCP Platform & Internal AI Workflow Automation"
domain: "Regional Fintech · Operations & Commercial Systems"
year: 2026
problem: "Non-technical operations, support, and account teams were spending hundreds of hours monthly on repetitive cross-tool workflows across Workspace, Ads, ticketing, and merchant messaging—while ad-hoc local AI scripts created credential and security risks."
architecture: "Centralized Python FastMCP servers deployed on Kubernetes behind internal auth, an OpenAI-assisted Zendesk browser bookmarklet (JS + Apps Script), a Meta WhatsApp Business API merchant outreach tool, and an evaluated campaign-ops AI agent."
tradeoffs: "Chose coarse-grained, typed MCP tools on shared Kubernetes over thin REST wrappers or local stdio scripts—trading initial cluster/OAuth setup time for centralized auditability and zero-friction onboarding."
impact: "Saved hundreds of internal staff-hours per month across operations and account management, cut weekly campaign-planning overhead, and improved frontline support triage speed."
stack:
  - Python
  - FastMCP
  - Kubernetes
  - OpenAI API
  - Meta WhatsApp Business API
  - JavaScript
  - Google Apps Script
relatedPostSlug: "designing-internal-mcp-servers"
order: 1
---

## Problem

Operations, marketing, and commercial account teams depended on manual workflows spanning Google Workspace, Google Ads, Zendesk, and merchant messaging channels. Individual experiments with AI scripts didn't scale safely: distributing raw OAuth tokens or Python environments to non-technical laptops was a non-starter for security and IT.

## Architecture

- **Shared MCP Layer on Kubernetes:** Deployed internal Google Workspace and Ads MCP servers using **FastMCP (Python)** on Kubernetes, centralizing OAuth token scoping, rate limiting, and audit logging.
- **In-Context Support Assist:** Embedded an OpenAI-assisted bookmarklet directly inside Zendesk via JavaScript and Google Apps Script so L1 agents received next-step recommendations without switching tabs.
- **Commercial Automation & Evals:** Built an internal merchant outreach tool backed by the **Meta Business Account WhatsApp API** and an internal campaign-planning agent verified against a versioned eval suite before touching live operational data.

## Trade-offs

1. **Centralized Kubernetes hosting vs. local stdio MCPs:** Added initial deployment and ingress configuration, but eliminated per-laptop secret sprawl and made onboarding non-technical staff trivial.
2. **Bookmarklet vs. custom Zendesk Marketplace app:** Bypassed lengthy Marketplace review cycles to iterate directly with frontline support teams, accepting lightweight DOM coupling that is easy to monitor and patch.
3. **Coarse-grained workflow tools vs. raw API wrappers:** Narrowing the tool surface reduced flexibility for one-off queries, but dramatically improved tool-selection reliability and latency.

## Impact

- Saved hundreds of hours per month across non-technical internal teams via secure, self-serve MCP access.
- Reduced weekly campaign-planning and merchant follow-up overhead while maintaining strict permission boundaries.
- Established an evaluation-driven pattern for shipping internal AI tools safely.
