---
title: FHIR Preflight
slug: fhir-preflight
summary: Checking health data before integration, with AI explanations that are governed.
kind: Health data · AI governance
status: In progress
order: 10
stack: [Python, FastAPI, HL7 FHIR validator, vLLM, Qwen3, Modal, Docker]
links:
  - label: Code on GitHub ↗
    href: https://github.com/r-delune/fhir-preflight
---

A working demo that checks FHIR health-data messages against a defined profile using the official HL7 validator, then explains each problem in plain English with a hosted open-source AI model. The validator alone decides pass or fail. The AI only explains, and a person reviews every explanation before it goes into the report.

The engineering is half of it. The other half is the governance record. The project is built under an IEC 62304-inspired lifecycle, with requirements, risk management, decision records, a list of third-party components, traceability from each requirement to its tests, and a build journal that records what went wrong as well as what worked. It also includes an EU AI Act applicability assessment and an MDR intended-purpose analysis. All of it can be browsed inside the app.

The code was written with an AI coding agent, working under the same rules: stop at every checkpoint, record every decision, and never claim approval it doesn’t have. Synthetic data only. No compliance is claimed.
