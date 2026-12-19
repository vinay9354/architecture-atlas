# Architecture Atlas

**A free, open-source, visual-first learning repository for Solutions Architecture, system design,
cloud, data, and AI architecture.**

Site: <https://vinay9354.github.io/architecture-atlas/> (deploys from `main` via GitHub Pages once
Pages is enabled in the repository settings).

## What it is

A curriculum that teaches you to understand, explain, design, evaluate, document, and defend real
architectures, not to memorize product names. Thirty domains cover software and computer science
foundations, architecture thinking and requirements, software and distributed architecture, APIs and
integration, databases and data engineering, messaging and streaming, networking, cloud and
Kubernetes, security, reliability, performance, observability, DevOps and platform engineering,
FinOps, enterprise architecture, and the full AI stack: ML foundations, LLMs, RAG, agents, MCP and
A2A, model serving, and AI governance. It ends in design exercises, labs, and end-to-end case studies.

Every substantial page has learning objectives, a mental model, an original diagram (Mermaid), a
worked example, trade-offs, failure modes, a small exercise, a knowledge check, and dated references.
Explanations are vendor-neutral; AWS examples appear where they help.

## Who it is for

Primarily engineers with working cloud and DevOps experience who want to grow into broader
architecture roles. Written to stay readable for motivated beginners, with advanced (Level 3) sections
marked for experienced engineers.

## Status (2026-12-19)

Foundation, core learning path (Phase 2), software and distributed architecture (Phase 3), and cloud
and enterprise architecture (Phase 4, batches 4A and 4B), data architecture (Phase 5), AI and ML
foundations (Phase 6), generative AI, RAG, agentic AI, and AI platforms, evaluation, and safety
(Phase 7, batches 7A, 7B, and 7C), and industry architectures, case studies, emerging architectures,
the design studio, quizzes, and interactive visualizations (Phase 8, batches 8A, 8B, and 8C)
written:

- Repository structure, MkDocs Material site, CI (build, validation, link check, Pages deploy).
- Complete 30-domain curriculum index and a machine-readable coverage matrix with 140 topic entries,
  each mapped to its page (`curriculum/coverage.yaml`); every entry is now written.
- Twenty learning pages in **Draft** status: the Solutions Architect role; the D01 fundamentals
  (requirements, stakeholders and success metrics, constraints and scope, As-Is/To-Be and build vs
  buy, quality attributes, SLOs and error budgets, ADRs and governance, C4); networking fundamentals
  and protocols; relational databases; caching; message queues; API design; integration architecture;
  distributed systems fundamentals; high availability; performance fundamentals; capacity estimation.
- Lab 01 (latency and throughput, standard-library Python, tested in CI) and a D01 domain quiz.
- Phase 3, all **Draft**: five CS foundations pages (D02), architecture styles, microservices, and
  application and distributed patterns (D03), consistency, transactions and sagas, resilience, and
  partitioning (D04), the twelve-step design method, four design exercises (URL shortener, rate
  limiter, distributed cache, job scheduler), and Labs 03, 04, 05, 08, and 09 with CI smoke tests.
- Phase 4A, all **Draft**: network security and hybrid connectivity (D09), cloud service models,
  landing zones, compute sizing, multi-account strategy, and providers (D10), containers, Kubernetes,
  and the cloud-native ecosystem (D11), the full security architecture domain (D12: principles and
  threat modeling, IAM, network, application, data, supply chain, security operations, compliance),
  case studies 01, 08, and 15, two platform exercises (multi-account landing zone, zero-trust
  enterprise), and Labs 10, 12, 14, and 15 with CI smoke tests.
- Phase 4B, all **Draft**: reliability engineering, disaster recovery, and advanced resilience (D13),
  observability, monitoring and on-call, and incident management (D15), the DevOps lifecycle, CI/CD,
  Infrastructure as Code, DevSecOps, and platform engineering (D16), FinOps and sustainable
  architecture (D17), enterprise architecture practice, frameworks, modernization, and hybrid and
  multi-cloud (D18), Well-Architected and cloud adoption frameworks (D28), case studies 09, 10, and 11,
  the multi-region disaster recovery exercise, and Labs 11 and 13 with CI smoke tests.
- Phase 5, all **Draft**: NoSQL, advanced database architecture, and storage (D06), data modeling and
  governance, pipelines, warehouses/lakes/lakehouses and data mesh, processing engines and table
  formats, OLTP vs OLAP and BI (D07), event-driven architecture, event streaming, and messaging
  technologies compared (D08), case studies 12 (lakehouse) and 13 (real-time fraud detection), the
  data lake, CDC pipeline, and real-time analytics exercises, and Labs 02, 06, 07, and 16.
- Phase 6, all **Draft**: AI, ML, and learning paradigms; math for machine learning; classical
  machine learning with evaluation basics (D19); neural networks and deep learning, the ML lifecycle,
  MLOps, and ML infrastructure (D20); and the recommendation engine exercise.
- Phase 7A, all **Draft**: LLM fundamentals, LLM architecture decisions, and prompt and context
  engineering (D21); RAG fundamentals, ingestion and chunking, embeddings and vector indexes,
  retrieval and reranking, advanced RAG patterns, and RAG platform components (D22); case study 16
  (document RAG with access control), the enterprise RAG exercise, and Labs 17-20.
- Phase 7B, all **Draft**: agent fundamentals, components and runtime, agent and multi-agent patterns,
  memory, tools and actions, MCP and A2A protocols (checked against MCP revision 2026-07-28 and A2A
  1.0.0), and advanced and long-running agents (D23); case studies 17 (support assistant with human
  handoff), 19 (secure MCP server), 20 (cloud operations agent), and 21 (multi-agent research), the MCP
  server platform exercise, and Labs 21-23.
- Phase 7C, all **Draft** unless noted: GPU infrastructure and distributed training, model serving and
  inference, serving technologies compared, and AI platform and LLMOps (D24); AI evaluation, AI
  observability, AI safety and security, and NIST AI RMF and OWASP GenAI guidance (D25); advanced AI
  architectures (D27); case studies 18 (multi-model AI gateway), 22 (model serving on Kubernetes), 23
  (LLM evaluation and observability), 24 (multimodal knowledge assistant), and 25 (production AI
  platform with governance); the AI gateway and GPU inference cluster exercises, the AI platform
  exercises collection (Outline), and Labs 24-25.
- Phase 8A, all **Draft**: industry architectures for e-commerce, banking and finance, healthcare, media
  and streaming, IoT and industrial, logistics and supply chain, enterprise applications, and other
  industries (D26); case studies 02 (monolith modernization), 03 (multi-tenant SaaS), 04 (flash-sale
  e-commerce), 05 (payment and order saga), 06 (real-time notifications), 07 (centralized logging and
  security monitoring), and 14 (enterprise API platform). All 25 case studies are now written.
- Phase 8B, all **Draft**: edge and distributed cloud, real-time systems, search architecture,
  blockchain and Web3, privacy-preserving computing, and cyber resilience (D27); diagram tools (D01),
  application architecture for web, mobile, and SaaS (D05), and scaling and optimization techniques
  (D14); the five exercise collections (D29) as guided exercises with worked numbers and a grading
  rubric; and the AI system design decisions (D30).
- Phase 8C, all **Draft**: a quiz for every one of the thirty domains (twelve questions in three
  levels for D02-D30) and five interactive visualizations (latency budget calculator, cache hit/miss
  explorer, consistency timeline, RAG pipeline explorer, agent trace viewer) that run entirely in the
  browser, with their models tested in CI.
- Seven Architecture Decision Records for the repository itself.

Every curriculum topic now has a page, a domain quiz, and a place in the learning paths. The quality
and review pass (Phase 9) comes next: see [`ROADMAP.md`](ROADMAP.md) and the
[coverage matrix](docs/appendices/coverage-matrix.md). No page is marked `Reviewed` yet.

## Quick start

```bash
git clone https://github.com/vinay9354/architecture-atlas.git
cd architecture-atlas
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
mkdocs serve        # open http://127.0.0.1:8000/
```

Validate before a pull request:

```bash
python scripts/validate-content.py && python scripts/build-coverage.py --check && mkdocs build --strict
```

Or `scripts/build-local.sh check`. See [`CONTRIBUTING.md`](CONTRIBUTING.md) for the full workflow.

## Repository layout

```text
docs/            Site content (Markdown). One directory per curriculum section; docs/assets for served files.
curriculum/      coverage.yaml - the machine-readable coverage matrix (source of truth for topic status).
scripts/         validate-content.py, build-coverage.py, check-assets.py, build-local.sh
templates/       topic, lab, case-study, and ADR templates
labs/            Lab code (local/, cloud-optional/, solutions/)
examples/        Runnable examples, configurations, sample data, example ADRs
tests/           unittest suites for tooling and examples
.github/         Workflows (docs-build, link-check, pages), issue and PR templates
MASTER_PROMPT.md The full project specification this repository is built from
```

## Licenses

- **Code, scripts, configuration, demos:** [MIT](LICENSE).
- **Educational text and original diagrams:** [CC BY 4.0](LICENSE-DOCS.md).
- **Third-party material:** its own license, listed in [`THIRD_PARTY_NOTICES.md`](THIRD_PARTY_NOTICES.md)
  and [`ASSET_ATTRIBUTION.md`](ASSET_ATTRIBUTION.md).

Product names and logos are the property of their owners; mention does not imply endorsement.

## Contributing and support

- Corrections, new topics, broken links, lab bugs, accessibility: use the issue templates
  (see [`SUPPORT.md`](SUPPORT.md)).
- Security problems: private reporting, see [`SECURITY.md`](SECURITY.md).
- Writing pages, diagrams, and labs: [`CONTRIBUTING.md`](CONTRIBUTING.md).
- Community standards: [`CODE_OF_CONDUCT.md`](CODE_OF_CONDUCT.md).
