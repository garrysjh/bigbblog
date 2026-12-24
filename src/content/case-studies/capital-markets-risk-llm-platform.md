---
title: "Market Risk LLM Integration & Kubernetes Data Platform"
domain: "Tier-1 Investment Bank · Capital Markets IT"
year: 2025
problem: "Risk analysts manually triaged roughly a thousand daily counterparty risk breaches inside a legacy Java/Sybase stack, while internal data teams needed a secure, standardized notebook environment inside corporate network boundaries."
architecture: "Isolated LLM breach-analysis service behind Spring Boot boundaries integrated into existing Java Servlets/JSP risk views, a Spring Boot + Control-M replacement for legacy CFT-to-Sybase batch loads, and a multi-user JupyterHub cluster managed via Docker, Kubernetes, and Helm."
tradeoffs: "Wrapped the legacy risk portal with incremental Spring Boot service boundaries instead of a risky full rewrite, preserving strict compliance/audit controls while delivering LLM-assisted triage."
impact: "Served ~100 daily risk analysts reviewing ~1,000 breaches/day, maintained self-service JupyterHub for ~200 daily internal users, and eliminated brittle manual file-transfer steps."
stack:
  - Java
  - Spring Boot
  - TypeScript
  - React
  - Docker
  - Kubernetes
  - Helm
  - Sybase
  - Control-M
  - Python
relatedPostSlug: "integrating-llms-legacy-enterprise-stacks"
order: 2
---

## Problem

Counterparty risk analysts worked across high-volume daily breach queues in a mature Java Servlets/JSP and Sybase environment where downtime or unverified outputs were unacceptable. In parallel, internal engineering and quantitative teams needed repeatable, secure Jupyter environments without data leaving corporate infrastructure.

## Architecture

- **LLM Service Isolation:** Placed LLM breach analysis behind typed Spring Boot service boundaries with strict schema validation, timeouts, and deterministic fallbacks so the legacy risk portal remained resilient under all failure modes.
- **Batch Pipeline Modernization:** Replaced a legacy CFT file-transfer workflow with a Java Spring Boot + Shell service orchestrated by **Control-M**, automating daily migrations into Sybase with structured logging and retry semantics.
- **Multi-Tenant JupyterHub on Kubernetes:** Maintained an internal JupyterHub platform using **Docker, Kubernetes, and Helm charts**, extending JupyterLab with custom TypeScript plugins via JupyterLab's extension API.

## Trade-offs

1. **Incremental strangler-fig boundary vs. full UI rewrite:** Kept existing Servlets/JSP audit trails intact and shipped analyst value months sooner, accepting some legacy frontend constraints.
2. **Self-hosted Kubernetes JupyterHub vs. managed cloud notebooks:** Required ongoing Helm and base-image maintenance, but satisfied banking data-residency and security policies.

## Impact

- Delivered daily LLM-assisted counterparty risk breach triage for ~100 internal analysts (~1,000 breaches/day).
- Standardized notebook infrastructure and custom TypeScript extensions for ~200 daily internal users on Kubernetes.
- Automated daily Sybase data migrations under Control-M, removing a fragile legacy CFT dependency.
