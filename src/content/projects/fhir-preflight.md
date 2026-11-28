---
title: FHIR Preflight
slug: fhir-preflight
summary: Checks health data before integration and explains the problems in plain English.
kind: Health data · AI governance
status: In progress
order: 90
stack: [Python, FastAPI, HL7 FHIR validator, vLLM, Qwen3, Modal, Docker]
links:
  - label: Code on GitHub ↗
    href: https://github.com/r-delune/fhir-preflight
---

A working demo that checks FHIR health-data messages against a defined profile using the official HL7 validator, then explains each problem in plain English with a hosted open-source AI model. The validator decides whether a message passes. The AI model only explains the results, and a person reviews each explanation before it goes into the report.

Alongside the code there is a full governance record. The project is built under an IEC 62304-inspired lifecycle, with requirements, risk management, decision records, a list of third-party components, traceability from each requirement to its tests, and a build journal that records what went wrong as well as what worked. It also includes an EU AI Act applicability assessment and an MDR intended-purpose analysis. All of it can be browsed inside the app.

I used an AI coding agent during development and kept a record of the decisions and test results. The demo uses synthetic data and has not been certified for clinical use.
