---
author: Garry Shi
pubDatetime: 2026-01-22T09:00:00Z
title: Notes on Shipping Internal MCP Servers & Applied AI Workflows
slug: designing-internal-mcp-servers
featured: false
draft: false
tags:
  - Applied AI
  - Architecture
  - Agents
  - mcp
  - kubernetes
description: Lessons from deploying shared FastMCP servers on Kubernetes, designing coarse-grained tool schemas, embedding helpers where teams work, and running lightweight evals.
---

Most Model Context Protocol (MCP) demos start with one developer running a local stdio server and a personal API key in `.env`. That works for a solo prototype, then breaks the moment you try to roll it out to 50 operations or commercial teammates.

As I've been building internal AI tools—shared MCP servers, support-triage helpers, and operational agents—the hardest problems rarely came down to which frontier model to pick. They came down to auth, where people already work, and keeping tool contracts narrow enough that the model can't fail silently on live operational data.

Here are the five patterns that made the biggest difference.

## 1. Centralize MCP Servers on Kubernetes Instead of Local Scripts

Non-technical teammates shouldn't manage Python virtual environments, refresh expired OAuth tokens, or store raw service credentials on their laptops. Moving internal MCP servers (such as Google Workspace and Ads integrations built with FastMCP) onto a shared Kubernetes deployment solved two problems at once:

- **Permission boundaries outside the prompt:** Scoped OAuth tokens, rate limits, and audit logs live on the server where IT and security can actually review them. Never rely on system-prompt instructions to stop a model from accessing a restricted resource.
- **Zero-friction onboarding:** New users connect to an internal endpoint instead of debugging local installs. When the secure path is also the easiest path, people stop pasting internal spreadsheets into personal chat tabs.

## 2. Design Coarse-Grained, Strictly Typed Tool Schemas

Exposing 30 thin wrappers over raw REST endpoints forces the model to play API detective on every turn, driving up token usage, latency, and argument errors. Wrapping the actual business workflow into a small set of typed tools with explicit enums and actionable error strings consistently improved reliability more than switching to a larger model:

```python
from datetime import date
from typing import Literal
from fastmcp import FastMCP
from pydantic import BaseModel, Field

mcp = FastMCP("internal-ops-mcp")

class CampaignSummary(BaseModel):
    campaign_id: str
    status: Literal["active", "paused", "ended"]
    spend_sgd: float
    redemptions: int

@mcp.tool()
async def get_campaign_snapshot(
    merchant_id: str = Field(..., pattern=r"^MRC-[0-9]{5}$"),
    start_date: date = Field(..., description="ISO date YYYY-MM-DD (SGT)"),
    end_date: date = Field(..., description="ISO date YYYY-MM-DD (SGT)"),
) -> CampaignSummary | dict[str, str]:
    """Fetch aggregated campaign spend and redemptions for one merchant."""
    if end_date < start_date:
        return {"error": "end_date must be on or after start_date (YYYY-MM-DD)."}

    # Validate caller scope, fetch concurrently, and return only fields the model needs
    raw = await fetch_internal_campaign_metrics(merchant_id, start_date, end_date)
    return CampaignSummary(
        campaign_id=raw["id"],
        status=raw["status"],
        spend_sgd=round(raw["spend_cents"] / 100, 2),
        redemptions=raw["redemptions"],
    )
```

Notice what stays out of the LLM's hands: date validation, currency math (`spend_cents / 100`), regex ID checks, and trimming 40 KB of raw internal JSON down to four typed fields.

## 3. Meet Users Inside the Tab They Already Have Open

Forcing frontline staff to copy-paste ticket details into a separate internal AI chat portal kills adoption—even a 20-second context switch feels heavy when someone is clearing 80 support tickets a day.

For L1 support triage, embedding a lightweight OpenAI-powered helper directly inside Zendesk via a browser bookmarklet and Google Apps Script got far higher daily usage than a standalone portal would have. Before building a new UI, check whether you can attach the helper to the CRM, ticketing tool, or spreadsheet the team already lives in.

## 4. Treat Lightweight Evals as Unit Tests Before Giving Write Access

Read-only summarization is forgiving; pulling live campaign data or preparing operational actions is not. You don't need a heavy evaluation platform on day one. A version-controlled set of 20–40 real historical requests—including messy formatting, missing IDs, and out-of-scope asks—catches regressions whenever you edit a prompt or tool schema:

- Did the agent select the right tool with valid parameter types?
- Did it ask for clarification instead of inventing a missing `merchant_id`?
- Did it refuse actions outside its permission scope?

## 5. Manage Latency and Measure Real Workflow Time

Every serial tool call adds both inference and network round-trips. Pre-aggregating lookups inside a single Python tool (`asyncio.gather`), caching slowly changing lookup metadata with a short TTL, and tracking real workflow metrics (hours saved per week on campaign planning or ticket triage) keeps both latency and stakeholder confidence healthy.

The main takeaway for me so far is that shipping applied AI inside an organization looks a lot like regular systems engineering: narrow interfaces, real auth boundaries, deterministic fallbacks, and automated tests.
