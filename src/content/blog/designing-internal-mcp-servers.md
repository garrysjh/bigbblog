---
author: Garry Shi
pubDatetime: 2026-01-22T09:00:00Z
title: Notes on Designing Internal MCP Servers for Team Workflows
slug: designing-internal-mcp-servers
featured: false
draft: false
tags:
  - Applied AI
  - Architecture
  - learning
  - mcp
  - kubernetes
description: What I've been learning about tool schemas, permission boundaries, deterministic fallbacks, and latency trade-offs when exploring internal MCP servers.
---

Most Model Context Protocol (MCP) tutorials start with a single developer running a local stdio server with a personal API key in `.env`. As I've been digging into how MCP actually holds up once you move beyond solo prototypes to shared internal tools for non-technical staff, a few patterns keep coming up.

These are my working notes on the design trade-offs I've been learning around internal MCP servers (like Python FastMCP services deployed on Kubernetes).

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

The biggest takeaway for me so far is that good internal MCP design looks much more like careful API design than prompt engineering: small surface area, strict contracts, real auth boundaries, and predictable failure handling.
