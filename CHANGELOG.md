# Changelog

All material changes to content and tooling, newest first. Technical corrections to published pages
name the page, the correction, and the source that prompted it.

Format follows the spirit of [Keep a Changelog](https://keepachangelog.com/en/1.1.0/).

## [Unreleased]

### Added — 2026-12-19, quizzes and interactive visualizations (Phase 8C)

- A quiz for each of the 29 remaining domains (D02-D30): twelve questions in three levels
  (understand, apply, architect), at least two calculations per quiz using the pages' AtlasMart
  numbers, hidden answers linked to the pages, scoring bands, and review notes. The quizzes index
  lists all thirty.
- Five interactive visualizations in a new section: latency budget calculator, cache hit/miss
  explorer, consistency timeline, RAG pipeline explorer, and agent trace viewer. Each runs entirely
  in the browser with simulated data, works by keyboard, has a static worked example for readers
  without JavaScript, and states its simplifications. Defaults reproduce the linked pages and labs
  (for example Lab 02's hit ratios and Lab 23's traces). Topic pages link them from Related topics.
- ADR-0007 records the approach: dependency-free scripts, pure models tested with Node's built-in
  test runner (run from the Python test suite, so CI covers them), and a test that fails the build
  if a visualization script uses network calls, storage, cookies, generated code, or HTML injection.
- CI now sets up Node before the unit tests.

### Changed — 2026-12-19

- Cross-page fixes found while writing the quizzes: session guarantees table gains monotonic writes;
  the API page says why the reschedule `PUT` needs an idempotency key; the data pipeline figure
  sends tracking events through the outbox topic; the data platform search brief uses the ×5 peak
  factor; the edge page's drain summary matches its worked example; the EA frameworks table, the AI
  platform exercises, the AI platform page, the evaluation figure's canary, the model serving review
  note, Lab 23's expected output, the ML lifecycle review note, the Lost-in-the-Middle pointer, the
  data security retention note, and the industry pages' table headings were aligned. Remaining
  differences are listed under Phase 9 in the roadmap.

### Added — 2026-12-17, emerging architectures and design studio (Phase 8B)

- Six topic pages (Draft) for D27: edge and distributed cloud, real-time systems, search architecture,
  blockchain and Web3, privacy-preserving computing, and cyber resilience. Each has maturity labels
  marked as the page's own judgment, a worked example, and a standard-library mini-lab whose output was
  captured from a real run.
- Three topics that had stayed Planned since earlier phases (Draft): diagram tools (D01-T09),
  application architecture for web, mobile, and SaaS (D05-T01), and scaling and optimization
  techniques (D14-T02).
- The five exercise collections (D29) move from Outline to Draft: every brief without a full exercise
  now has worked numbers, a strong answer, common mistakes, and a self-check, and each page has a
  grading rubric. Briefs link the case studies and industry pages that now cover them.
- The design method's AI system design decisions (D30-T02) move to Draft: each decision links its AI
  page, with a walk-through of how AtlasMart's support agent assistant made each one.
- With this batch all 140 curriculum topics are written (Draft). Older pages that listed now-written
  pages as planned link them instead, and the quizzes index lists the knowledge checks of the 8A and
  8B pages.
- Standards and versions checked on 2026-12-17 and recorded in each page's review notes, among them
  ArchiMate 4 (April 2026), MITRE ATT&CK v20.1, W3C DIDs v1.0 and v1.1 draft, VC Data Model 2.0,
  WebTransport, Service Workers, Web App Manifest, and Push API drafts, SLSA v1.2, and the NIST IR
  8374 revision.

### Changed — 2026-12-17

- AtlasMart consistency: the data platform search brief now uses the catalogue figures shared with
  the e-commerce page and the application search brief (8 KB documents, 6 searches per daily user,
  stock changes from order lines).

### Added — 2026-12-12, industry architectures and core case studies (Phase 8A)

- Eight topic pages (Draft) for D26: e-commerce, banking and finance, healthcare, media and
  streaming, IoT and industrial, logistics and supply chain, enterprise applications, and other
  industries. Each has a reference architecture, a worked example, and a standard-library mini-lab
  whose output was captured from a real run.
- Seven case studies (Draft): 02 monolith to modular monolith and microservices (Dunmarrow Travel), 03
  multi-tenant SaaS with tenant isolation (Tessaline Software), 04 e-commerce with flash-sale traffic
  (Brisklow Outfitters), 05 payment and order saga with idempotency (Vellacourt Market), 06 real-time
  notification and event platform (Cindral Delivery), 07 centralized logging and security monitoring
  (Wexmoor Utilities), and 14 enterprise API platform (Stellbrook Bank). All 25 case studies are now
  written.
- Standards and versions checked on 2026-12-12 and recorded in each page's review notes, among them
  FAPI 2.0 Security Profile (Final), RFC 9745 and RFC 8594, MQTT 5.0, OPC UA 1.05, OCSF 1.10, the
  OpenTelemetry logs data model, HLS (RFC 8216 and its draft second edition), WebRTC 1.0, and PCI DSS
  v4.0.1.
- New glossary terms for industry architectures, and links from earlier pages that had listed these
  pages as planned.

### Changed — 2026-12-12

- GitHub Actions moved to releases that run on Node 24, ahead of the Node 20 removal: checkout v7,
  setup-python v7, setup-node v7 (Node 24 for markdownlint), upload-artifact v7, gitleaks-action v3,
  configure-pages v6, upload-pages-artifact v5, deploy-pages v5, and create-issue-from-file v6.
- AtlasMart consistency: the Phase 6 ETA example's "4 fulfilment origins" are now 4 origin hubs (the
  one distribution centre plus three carrier injection hubs), and the product search brief uses the
  50,000-product catalogue used elsewhere.

### Added — 2026-12-12, AI platform, evaluation, and safety batch (Phase 7C)

- Nine topic pages (Draft): GPU infrastructure and distributed training; model serving and inference;
  serving technologies compared; AI platform and LLMOps (D24); AI evaluation; AI observability; AI
  safety and security; NIST AI RMF and OWASP GenAI guidance (D25); advanced AI architectures (D27).
  Each has a standard-library mini-lab whose output was captured from real runs.
- Version-sensitive facts carry the date checked: Kubernetes DRA and device plugins (v1.37
  documentation), serving-project status (TorchServe and Hugging Face TGI archived, BentoML joined
  Modular, Kubeflow Model Registry renamed Kubeflow Hub), OpenTelemetry GenAI conventions (Development
  status), OWASP LLM Top 10 2026, MITRE ATLAS release 2026.11, NIST AI RMF 1.0 and AI 600-1.
- NIST's draft successor to the AI RMF, the Super Intelligence Risk Management Framework (SI RMF 2.0,
  initial public draft of 9 December 2026), is noted on the NIST guidance page, case study 25, and the
  enterprise architecture frameworks page; AI RMF 1.0 is still taught as the final version.
- Case studies (Draft): 18 multi-model AI gateway (Veridane Insurance), 22 model-serving platform on
  Kubernetes (Orbitell Media), 23 LLM evaluation and observability platform (Quillmark Software), 24
  multimodal knowledge assistant (Fenwright Manufacturing), 25 production AI platform with governance
  (Marrowind Group); all fictional companies. Exercises (Draft): AI gateway and GPU inference cluster;
  the AI platform exercises collection (Outline) covers all eighteen D29-T05 problems.
- Labs 24 (prompt injection against layered defenses in a toy application) and 25 (comparing two
  models' outputs on a versioned, hash-checked evaluation dataset with a release gate). Both use fixture
  data and a scripted stand-in for the LLM; nothing touches a network.
- AtlasMart's running example gains its platform view: 19,000 model calls a day (53.5M input and 4.3M
  output tokens, 35.35 CU a day hosted), an illustrative 40 CU per GPU-hour, golden set v3 with 25
  must-pass safety cases, and a release gate that blocks any metric drop over 2 points.
- Glossary: 61 new terms in an "AI platforms, evaluation, and safety" section, 869 terms in total.

### Added — 2026-12-05, agentic AI, MCP, and A2A batch (Phase 7B)

- Seven topic pages (Draft): agent fundamentals; agent components and runtime; agent and multi-agent
  patterns; agent memory; tools and actions; MCP and A2A protocols; advanced and long-running agents.
  Each has a standard-library mini-lab whose output was captured from real runs.
- MCP descriptions follow specification revision 2026-07-28 (stateless requests, `server/discover`,
  Streamable HTTP headers, OAuth resource-server authorization with resource indicators and no token
  passthrough); A2A descriptions follow specification 1.0.0. Both checked 2026-12-04.
- Case studies (Draft): 17 customer-support assistant with human handoff (Lumora Mobile), 19 secure MCP
  server for read-only enterprise tools (Brennick Engineering), 20 cloud operations agent with least
  privilege and rollback (Nimbusreach Analytics), 21 multi-agent research workflow with bounded
  autonomy (Sablewood Research); all fictional companies. Exercise (Draft): MCP server platform.
- Labs 21 (tool-calling agent with read-only simulated tools), 22 (human approval before a simulated
  write), and 23 (agent traces, token use, latency, and estimated cost). All use a scripted stand-in for
  the LLM and simulated tools; nothing touches a network or real system.
- AtlasMart's running agent example: the support agent assistant (3,000 tasks a day, six tools behind a
  tool gateway, approvals for writes with a 150.00 supervisor threshold, per-task limits).
- Glossary: 56 new terms in an "Agentic AI, MCP, and A2A" section, 808 terms in total.

### Added — 2026-12-04, generative AI and RAG batch (Phase 7A)

- Nine topic pages (Draft) covering ten curriculum entries: LLM fundamentals; LLM architecture
  decisions; prompt and context engineering (D21-T03 and D21-T04); RAG fundamentals; document ingestion
  and chunking; embeddings and vector indexes; retrieval, hybrid search, and reranking; advanced RAG
  patterns; RAG platform components.
- Case study 16 (Draft): enterprise document RAG with access control (Thornquist Legal, a fictional law
  firm with ethical walls). Exercise (Draft): enterprise RAG for AtlasMart's whole workforce.
- Labs 17 (basic RAG pipeline), 18 (keyword, vector, and hybrid retrieval), 19 (chunking and
  similarity), and 20 (citations and access filters). All run locally with clearly labelled stand-ins
  for embedding models and LLMs; optional real-endpoint appendices are not executed.
- AtlasMart's running GenAI example: a support knowledge assistant for 400 agents with consistent
  corpus, chunk, token, and illustrative cost figures across pages.
- Glossary: 63 new terms in a "Generative AI and RAG" section, 752 terms in total.

### Changed — 2026-12-04

- OWASP Top 10 for LLM Applications references follow the 2026 edition (published October 2026,
  current on genai.owasp.org on the date checked); its numbering differs from the 2025 edition.
- Product names verified on provider docs: Microsoft Foundry (formerly Azure AI Foundry), Foundry IQ
  (Azure AI Search), Google's Gemini Enterprise Agent Platform (formerly Vertex AI).

### Added — 2026-11-29, AI and ML foundations batch (Phase 6)

- Seven topic pages (Draft): AI, ML, and learning paradigms; math for machine learning; classical
  machine learning (including evaluation basics: baselines, regression and classification metrics,
  calibration, offline vs online evaluation); neural networks and deep learning (through transformers);
  ML lifecycle; MLOps; ML infrastructure. Each has a standard-library Python mini-lab whose output was
  captured from real runs.
- Exercise (Draft): recommendation engine (D29-T03), now linked from the data platform collection.
- AtlasMart's running ML example: a delivery-ETA model (gradient-boosted trees on CPU) evaluated against
  the carrier's promised date, with consistent evaluation, cost, and rollout figures across the pages.
- Glossary: 51 new terms in an "AI and machine learning" section, 689 terms in total.

### Changed — 2026-11-29

- Section landing pages: 26 front-matter descriptions that were cut off mid-sentence (from the
  foundation batch) now read as complete sentences.

### Added — 2026-11-28, data architecture batch (Phase 5)

- Eleven topic pages (Draft): NoSQL databases; advanced database architecture; storage architecture;
  data modeling, metadata, and data governance; batch, streaming, ETL/ELT, and pipelines; warehouses,
  lakes, lakehouses, and data mesh; big data processing engines and table formats; OLTP vs OLAP,
  dimensional modeling, and BI; event-driven architecture; event streaming and log-based architecture;
  messaging technologies compared.
- Case studies (Draft): 12 data lakehouse with batch and streaming ingestion (Corvina Mobility), 13
  real-time fraud detection pipeline (Halvane Pay).
- Exercises (Draft): data lake, CDC pipeline, real-time analytics; the D29-T03 data platform exercise
  collection (Outline) with briefs for all ten listed exercises.
- Labs 02 (cache hit and miss), 06 (indexing and query plans in SQLite), 07 (SQL vs NoSQL access
  patterns), and 16 (event-driven workflow with an outbox, idempotent consumers, and a saga), each with
  results and a smoke test.
- Glossary: 97 new terms in three sections, 638 terms in total.
- Navigation, learning paths, quiz index, labs and case-study indexes, curriculum index, README, and
  roadmap updated; `curriculum/coverage.yaml` marks 84 topic entries Draft and 5 Outline.

### Changed — 2026-11-28

- Event Store partitioning: later-decision notes on the relational, scaling, and data security pages
  record the move to weekly partitions on `occurred_at` (advanced database architecture page).
- Consistency fixes across new pages: scan events reach the lakehouse through an outbox and a
  `scan-events` topic; the clickstream topic has 24 partitions, with 12 Bronze writer tasks; the
  event-driven page is framed as the step after the CDC pipeline exercise.

### Added — 2026-11-27, reliability, operations, delivery, cost, and enterprise batch (Phase 4B)

- Nineteen topic pages (Draft) covering twenty-one curriculum entries: reliability engineering;
  disaster recovery strategies; advanced resilience and failure containment; observability
  fundamentals (logs, metrics, traces); monitoring, alerting, and on-call; incident management and SRE
  practices; DevOps lifecycle and source control; CI/CD pipeline design and deployment strategies;
  Infrastructure as Code; DevSecOps and secure delivery; platform engineering; cloud cost models and
  FinOps; sustainable and carbon-aware architecture; enterprise architecture practice; enterprise
  architecture frameworks (also D28-T03 and D28-T04); legacy modernization and migration; hybrid and
  multi-cloud architecture; Well-Architected frameworks; cloud adoption frameworks.
- Case studies (Draft): 09 hybrid migration with private connectivity (AtlasMart's warehouse system),
  10 multi-region disaster recovery, 11 enterprise Kubernetes platform with GitOps.
- Exercise (Draft): multi-region disaster recovery for AtlasMart's 40-service retail platform.
- Labs 11 (distributed tracing and structured logging, W3C Trace Context in the standard library) and
  13 (GitOps reconciliation against a local Git repository), each with results and a smoke test.
- Glossary: 139 new terms in six sections, 541 terms in total.
- Navigation, learning paths, quiz index, labs and case-study indexes, curriculum index, README, and
  roadmap updated; `curriculum/coverage.yaml` marks 73 topic entries Draft and 4 Outline.

### Changed — 2026-11-27

- SLA page: a note records that NFR-7 was later extended to region loss (disaster recovery page).
- Cloud-native ecosystem page: a note records the later addition of Argo Rollouts as a sixth add-on.
- Landing-zone page: "application landing zones" renamed "workload landing zones", following
  Microsoft's October 2026 rename.
- Two TOGAF references now point to the public overview page; pubs.opengroup.org requires a sign-in.
- High-availability page: `domain` front matter aligned with the curriculum's domain title.

### Added — 2026-11-21, cloud, platform, and security batch (Phase 4A)

- Nineteen topic pages (Draft): network security, load balancing, and traffic flow; hybrid
  connectivity and VPNs; cloud service and deployment models; cloud building blocks and landing zones;
  compute options and sizing; multi-account strategy and infrastructure automation; cloud providers
  (principles before catalogs); containers and images; Kubernetes architecture and workloads;
  Kubernetes networking, storage, and service mesh; cloud-native ecosystem tools; and the whole
  security architecture domain (principles and threat modeling, identity and access management,
  network security, application security, data security and privacy, infrastructure and supply-chain
  security, security operations, compliance and regulatory frameworks).
- The first end-to-end case studies (Draft): 01 highly available three-tier web application, 08
  multi-account landing zone and hub-and-spoke network, 15 zero-trust application architecture.
- Design exercises (Draft): multi-account landing zone and zero-trust enterprise; the D29-T04 cloud and
  enterprise platform exercise collection (Outline) with briefs for all thirteen listed exercises.
- Labs 10 (REST API authentication and validation), 12 (local Kubernetes deployment), 14 (network
  segmentation), and 15 (infrastructure module and static checks), each with code, results, and a
  smoke test. Lab 12's cluster steps and the Docker parts of Labs 14 and D11-T01 were not executed by
  the author (no container runtime available); their pages say so.
- Glossary: 149 new terms in six sections (cloud foundations; containers and Kubernetes; network
  security and hybrid connectivity; security principles, identity, and data protection; security
  operations, supply chain, and compliance; deployment and data recovery), 402 terms in total.
- Navigation, learning paths, quiz index, labs and case-study indexes, curriculum index, README, and
  roadmap updated; `curriculum/coverage.yaml` marks 52 topic entries Draft and 4 Outline.

### Changed — 2026-11-21

- CI installs Terraform 1.15.6 (`hashicorp/setup-terraform` v4) so Lab 15's `fmt`, `validate`, and
  `test` checks run instead of being skipped. The module has no providers, so nothing is downloaded.
- `.gitignore` excludes Terraform and OpenTofu working directories and state files.
- Curriculum index: the "Written" column is now generated from `curriculum/coverage.yaml` for every
  domain (it had not been updated for D02-D04 in Phase 3).

### Fixed — 2026-11-21

- Six new diagrams that rendered as unreadable strips were re-laid out: two side-by-side stacks
  (hypervisors, containers versus VMs) now stack vertically, a zone figure stacks its nodes, and three
  organizational-unit trees run left to right.

- Networking fundamentals: the address-plan step claimed `10.10.0.0/12` could summarize all AtlasMart
  prod networks. A `/12` must start on a multiple of 16 in the second octet, so that prefix is really
  `10.0.0.0/12` and overlaps other workloads. The text now uses `10.10.0.0/15` for two prod regions and
  explains the boundary rule.

### Added — 2026-11-20, software and distributed architecture batch (Phase 3)

- Thirteen topic pages (Draft): computers, operating systems, and Linux; data structures and
  algorithms; programming paradigms and concurrency; software design principles and clean code;
  software testing types and strategies; architecture styles; microservices architecture; application
  design patterns; distributed system patterns; consistency models, CAP, and PACELC; transactions,
  sagas, and delivery guarantees; resilience mechanics (timeouts, retries, backpressure); scaling,
  partitioning, and replication.
- The twelve-step architecture design method (D30-T01 Draft, D30-T02 Outline).
- Design exercises (Draft): URL shortener, rate limiter, distributed cache, job scheduler; exercise
  collection pages for D29-T01 and D29-T02 (Outline) with briefs for every listed exercise.
- Labs 03 (queue retries and dead-letter queue), 04 (idempotency and duplicates), 05 (race
  condition), 08 (sharding and consistent hashing), and 09 (replication lag), each with code under
  `labs/local/`, sample results under `labs/solutions/`, and a smoke test under `tests/examples/`.
- Glossary, navigation, learning paths, labs and quiz indexes, curriculum index, README, and roadmap
  updated; `curriculum/coverage.yaml` marks 33 topic entries Draft and 3 Outline.

### Changed — 2026-11-20

- Repository history rewritten so every commit is authored and committed by `vinay9354`; content
  unchanged.
- CI checkout fetches full history so the gitleaks secret scan can resolve the pushed commit range.

### Fixed — 2026-11-20

- `tests/examples/__init__.py` added: lab smoke tests were never discovered by
  `python -m unittest discover -s tests`, so CI did not run them. Discovery now runs 49 tests.
- Two exercise-collection diagrams switched to left-to-right layout (they rendered as thin strips);
  the circuit breaker state diagram's overlapping labels shortened.

### Added — 2026-11-15, core learning path batch (Phase 2)

- Fifteen topic pages (Draft): stakeholders, business capabilities, and success metrics; constraints,
  assumptions, dependencies, risks, and scope; As-Is and To-Be architecture, gap analysis, and build
  vs buy; SLAs, SLOs, SLIs, error budgets, and recovery objectives; trade-offs, principles, ADRs, and
  architecture governance; networking fundamentals (IP, CIDR, routing, DNS); transport and
  application protocols; relational databases and SQL internals; caching architecture; message
  queues and brokers; API design (REST, GraphQL, gRPC, async); integration architecture; distributed
  systems fundamentals, time, and coordination; high availability design; performance fundamentals
  and Little's Law.
- Lab 01: measure latency and throughput for a simple HTTP service (`labs/local/lab-01-latency-and-throughput/`,
  standard-library Python server and closed-loop load generator), sample results under
  `labs/solutions/lab-01/`, smoke test `tests/examples/test_lab01.py`.
- Quiz: architecture fundamentals (D01), 15 questions in three levels.
- Glossary: new terms for networking, databases, caching, messaging, distributed systems,
  availability, and governance.
- Navigation, learning paths, quiz index, labs index, curriculum index, README, and roadmap updated;
  `curriculum/coverage.yaml` marks 19 topic entries Draft.

### Added — 2026-11-15, foundation batch

- Repository structure and documentation stack: MkDocs 1.6.1, Material 9.8.1, pinned in
  `requirements.txt`.
- Community and license files: `README.md`, `CONTRIBUTING.md`, `CODE_OF_CONDUCT.md`,
  `SECURITY.md`, `SUPPORT.md`, `LICENSE` (MIT), `LICENSE-DOCS.md` (CC BY 4.0),
  `THIRD_PARTY_NOTICES.md`, `ASSET_ATTRIBUTION.md`, `ROADMAP.md`, `MASTER_PROMPT.md`.
- CI: `docs-build.yml` (validation, tests, strict build, markdownlint, gitleaks), `link-check.yml`
  (weekly lychee), `pages.yml` (GitHub Pages deploy). Issue templates (content correction, new topic,
  broken link, lab bug, accessibility, security hardening) and a pull request template.
- Tooling: `scripts/validate-content.py`, `scripts/build-coverage.py`, `scripts/check-assets.py`,
  `scripts/build-local.sh`, `Makefile`, `tests/content/test_coverage.py`.
- Curriculum: `curriculum/coverage.yaml` with all 30 domains and 140 topic entries from the master
  inventory; generated coverage matrix; curriculum index; learning paths; glossary.
- 33 section landing pages, each with an injected topic table.
- Templates: topic, lab, case study, ADR. ADR-0001 to ADR-0006.
- Learning pages (Draft): What does a Solutions Architect do?; Functional vs non-functional
  requirements; Architecture quality attributes and trade-offs; The C4 model; Estimating load,
  throughput, storage, and capacity.
