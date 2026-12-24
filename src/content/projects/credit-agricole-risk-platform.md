---
title: "Crédit Agricole CIB — Market Risk LLM & JupyterHub Platform"
description: "Enterprise LLM integration into Capital Markets counterparty risk systems, legacy CFT-to-Sybase data pipeline modernization in Java Spring Boot, and Kubernetes/Helm platform engineering for an internal JupyterHub cluster."
role: "Fullstack Software Engineer (Market Risk Delivery)"
organization: "Crédit Agricole Corporate & Investment Bank"
category: "enterprise"
status: "shipped"
year: 2025
impact: "LLM risk breach analysis serving ~100 daily users across ~1,000 breaches/day; maintained JupyterHub for ~200 daily users on Kubernetes/Helm; 3 hrs/day manual triage reduced in IT incident ML PoC."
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
order: 2
featured: true
---

## Overview

Across two stints in Capital Markets IT at Crédit Agricole CIB (Software Developer Intern in 2024, followed by Fullstack Software Engineer in Market Risk Delivery in 2025–2026), I worked on high-availability internal risk platforms, legacy batch-pipeline replacements, and self-service data science infrastructure used daily by risk analysts and developers.

> _Note: Architecture details are generalized to respect banking confidentiality._

## My Responsibilities

- **LLM Integration in Market Risk:** Designed and integrated an LLM workflow into internal counterparty risk systems (Java Servlets, JSP, Spring Boot) used by **~100 daily users** to analyze and predict roughly **1,000 risk breaches per day**.
- **Legacy Pipeline Modernization:** Built and deployed a **Java Spring Boot + Shell** solution to replace a legacy CFT file-transfer workflow, automating daily data migration into **Sybase** databases orchestrated via **Control-M**.
- **Platform Engineering (JupyterHub):** Maintained an internal **JupyterHub** platform serving **~200 daily users** deployed with **Docker, Kubernetes, and Helm charts**, and developed custom **JupyterLab** plugins in TypeScript using JupyterLab's extension API.
- **Applied ML & Stakeholder Advocacy:** Built an ML/NLP proof-of-concept (XGBoost, Word2Vec, SVM) to predict IT infrastructure incident causes, and created Plotly/Streamlit AI adoption dashboards presented in technical demos to IT leadership.

## Architecture & Key Decisions

```plaintext
[Control-M Scheduler]
        │ (Daily Batch Trigger)
        ▼
[Spring Boot + Shell Migration Service] ──► [Sybase Risk DB]
                                                   │
                                                   ▼
[Risk Analysts (~100 DAU)] ──► [Servlets / JSP / Spring Boot UI] ──► [Internal LLM Service]
                                                                      (1,000 breaches/day)
```

1. **Incremental modernization over full rewrite:** Rather than rewriting the mature Servlets/JSP risk portal from scratch, we exposed the LLM analysis capability behind clean Spring Boot service boundaries—delivering immediate analyst value while preserving existing compliance and audit controls.
2. **Deterministic batch orchestration via Control-M:** Replacing legacy CFT scripts with a structured Spring Boot + Shell service under Control-M gave operations teams clear retry semantics, centralized logging, and predictable SLA windows for daily Sybase loads.
3. **Kubernetes + Helm for multi-tenant JupyterHub:** Managing user notebook environments via Helm charts standardized image updates, resource quotas, and custom TypeScript JupyterLab plugin rollouts across ~200 daily users.

## Outcomes

- Deployed LLM-assisted counterparty risk breach analysis into daily production use for **~100 analysts** processing **~1,000 breaches/day**.
- Replaced a brittle legacy CFT migration step with an automated Spring Boot + Control-M pipeline into Sybase.
- Kept an internal Kubernetes-hosted JupyterHub platform reliable for **~200 daily users** and demonstrated a **3-hour/day** manual triage reduction in IT incident prediction PoC.
