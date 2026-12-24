---
author: Garry Shi
pubDatetime: 2026-12-20T09:00:00Z
title: Designing Internal MCP Servers for Enterprise Workflows
slug: designing-internal-mcp-servers
featured: false
draft: false
tags:
  - Applied AI
  - Architecture
  - mcp
  - kubernetes
description: Tool schemas, permission boundaries, deterministic fallbacks, and latency trade-offs when running internal MCP servers for non-technical teams.
---

Most Model Context Protocol (MCP) tutorials assume a single developer running a local stdio server with a personal API key in `.env`. Once you try to serve dozens of non-technical operations or commercial staff inside an organization, almost every assumption from that local setup breaks.

Here are the architectural decisions that mattered most when deploying internal MCP servers (such as Google Workspace and Ads integrations built with FastMCP on Kubernetes) so teams could use them safely every day.

## 1. Design Coarse-Grained Tool Schemas

Exposing 30 thin wrappers over raw REST endpoints forces the model to stitch multi-step API calls together on every turn. That drives up token usage, adds round-trip latency, and increases the odds of a malformed argument partway through a workflow.

Instead, wrap the actual business action into a small set of opinionated tools:

- Use strict JSON Schema enums and explicit field descriptions (including date formats like `YYYY-MM-DD` and timezone assumptions).
- Return compact, structured summaries rather than raw 40 KB API payloads that blow out the context window.
- Include actionable error strings when validation fails (for example, naming the missing required field or allowed enum values) so the model can self-correct on the next turn without guessing.

## 2. Enforce Permission Boundaries Outside the Prompt

Never rely on system-prompt instructions to stop an agent from reading a restricted folder or mutating production data. Treat every MCP tool call as untrusted input arriving at a backend API:

- **Per-user scoped tokens over shared service accounts:** Where possible, propagate the caller's identity (OAuth / SSO) so the downstream API enforces the exact permissions that employee already has.
- **Separate read and write tools:** Put destructive or state-changing actions behind explicit confirmation gates or separate write-scoped servers that only approved groups can reach.
- **Centralized hosting on Kubernetes:** Running FastMCP behind an internal ingress keeps secrets off employee laptops, gives security teams a single audit log of every tool invocation, and removes local Python setup friction.

## 3. Build Deterministic Fallbacks for Fragile Steps

LLMs are good at translating messy human requests into structured parameters, and bad at deterministic arithmetic, schema migrations, or guaranteed formatting.

Keep the boundary clean: let the model decide _which_ workflow to invoke and extract the inputs, then execute validation, calculations, and template rendering in plain Python code inside the MCP tool. If a downstream API rate-limits or times out, handle retries with exponential backoff inside the server rather than asking the LLM to retry in a loop.

## 4. Manage Latency Budgets

Every sequential tool call adds both LLM inference time and downstream network latency. Three practical levers keep interactive workflows responsive:

1. **Pre-aggregate read calls** inside a single MCP tool (using `asyncio.gather` in Python) instead of making the model issue five serial lookups.
2. **Cache slowly changing metadata** (account IDs, workspace schemas, lookup tables) in memory with a short TTL.
3. **Cap payload size** at the server boundary—trimming unused fields before returning JSON often shaves seconds off the next model turn.

Good internal MCP design looks less like prompt engineering and more like API design: small surface area, strict contracts, real auth boundaries, and predictable failure handling.
