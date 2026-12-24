---
author: Garry Shi
pubDatetime: 2025-12-18T09:00:00Z
title: What I Learned Integrating LLMs into Legacy Enterprise Stacks
slug: integrating-llms-legacy-enterprise-stacks
featured: false
draft: false
tags:
  - Applied AI
  - Architecture
  - Fintech
  - learning
  - java
description: Lessons from adding LLM workflows to Java/Spring Boot enterprise systems without breaking SLAs, audit trails, or deterministic business logic.
---

Greenfield AI apps are easy to sketch out: pick Python or TypeScript, wire up an SDK, stream tokens to a React frontend, and ship. Most enterprise environments I've worked in look nothing like that. They are mature Java Servlets, JSP views, Spring Boot services, Sybase or Oracle databases, and batch jobs orchestrated by Control-M serving internal analysts under strict audit requirements.

Working on bringing an LLM workflow into that kind of stack taught me that the real work isn't rewriting the core system—it's isolating probabilistic model behavior behind boring, predictable service boundaries. Here are the four lessons that stood out most to me.

## 1. Put the LLM Behind an Internal Service Boundary

Keep model calls, prompt templates, and provider SDKs out of legacy UI controllers and core transaction paths. Expose a narrow internal REST endpoint (or Spring Boot service module) that accepts a typed domain DTO and returns a typed response.

That gives you three immediate benefits:

- Legacy JSP/Servlet views only consume a clean JSON contract and never deal with prompt strings or token streaming quirks.
- Timeouts, circuit breakers, and fallback responses stay in one place—if the LLM endpoint slows down or errors out, the underlying risk portal stays 100% usable.
- Swapping models or migrating from an external API to a self-hosted endpoint doesn't require touching legacy application code.

## 2. Enforce Structured Outputs and Schema Validation

Free-form prose is hard for downstream enterprise UIs and audit logs to consume. Use JSON Schema / structured output modes from the model provider, then validate every response on the Java side (e.g., Jackson deserialization + Bean Validation) before surfacing it to users.

If the model returns a malformed enum, missing citation, or out-of-range confidence score, fail closed: log the raw payload for inspection and return a deterministic fallback ("automated summary unavailable—view raw breach record") instead of rendering broken data in front of an analyst.

```java
public record BreachAnalysisDto(
    @NotBlank String breachId,
    @Pattern(regexp = "LOW|MEDIUM|HIGH") String severity,
    @NotBlank String summary,
    @NotEmpty List<String> citedFields
) {}

public BreachAnalysisDto analyzeWithFallback(BreachRecord record) {
    try {
        BreachAnalysisDto dto = llmClient.analyze(record); // strict timeout (e.g. 4s)
        Set<ConstraintViolation<BreachAnalysisDto>> errors = validator.validate(dto);
        if (!errors.isEmpty()) {
            auditLog.warn("Schema validation failed for breach {}", record.id());
            return BreachAnalysisDto.fallback(record.id());
        }
        return dto;
    } catch (TimeoutException | RestClientException ex) {
        auditLog.error("LLM service unavailable for breach {}", record.id(), ex);
        return BreachAnalysisDto.fallback(record.id());
    }
}
```

## 3. Treat Evals as Regression Tests on Real Historical Cases

Enterprise teams rightly distrust black-box changes. Before rolling out a prompt edit or model upgrade to ~100 daily analysts, run a fixed evaluation set of 30–50 anonymized historical cases covering both routine records and ugly edge cases:

- **Schema pass rate:** Did 100% of responses parse cleanly into the expected DTO?
- **Groundedness:** Did the summary cite fields that actually exist in the input record rather than inventing numbers?
- **Latency & cost:** Did p95 latency stay within the interactive UI budget?

Keeping those evals in Git alongside the Spring Boot service turns prompt iteration from gut feel into a reviewable pull request.

## 4. Log Everything Needed for Audit and Debugging

In regulated environments, "the model said so" is never an acceptable audit trail. For every LLM invocation, persist:

- Request correlation ID and authenticated user/role
- Prompt template version and model identifier
- Input payload hash (or redacted snapshot) and validated output
- Latency, token counts, and whether a fallback path triggered

That audit table doubles as your best source of future eval cases: whenever an analyst flags a bad recommendation, you have the exact input and prompt version needed to reproduce and fix it.
