---
title: Diagram tools
description: "Drawing tools, diagrams as code, and model-based tools: Draw.io, Lucidchart, Mermaid, PlantUML, Structurizr, and ArchiMate, with review, drift, accessibility, and choice per audience."
domain: "Architecture thinking, requirements, and design fundamentals"
level: Intermediate
status: Draft
estimated_time: "60-75 minutes"
last_verified: 2026-12-17
coverage_ids:
  - D01-T09
prerequisites:
  - "C4 model: how to communicate software architecture"
  - Enterprise architecture frameworks
  - Trade-offs, principles, ADRs, and architecture governance
tags:
  - architecture-fundamentals
  - diagrams
  - diagrams-as-code
  - c4
  - archimate
  - accessibility
  - level-1-understand
  - level-2-apply
  - level-3-architect
---

# Diagram tools

> The C4 page taught what to draw; this page is about what to draw it *with*, which decides whether
> the diagram is still true in six months. A canvas picture, a text file rendered by the build, and
> a model that prints many views are three maintenance contracts. The same AtlasMart container view
> is written here in three notations so you can compare the source, not just the picture.

!!! abstract "Page facts"
    **Level:** Intermediate (the three tool families are Level 1; writing the same view in Mermaid,
    C4-PlantUML, and Structurizr DSL is Level 2; choosing a toolset per audience, review and drift
    controls, and where ArchiMate fits are Level 3) · **Status:** Draft · **Time:** 60-75 minutes ·
    **Last verified:** 2026-12-17

## Learning objectives

After this page you should be able to:

- Place a tool in one of three families (drawing, diagrams as code, model-based) and weigh it.
- Write a C4 container view in Mermaid, C4-PlantUML, and the Structurizr DSL, and compare sources.
- Explain ArchiMate as a language, name its current version, and check a tool's support for it.
- Put diagrams under review, linting, and drift checks; make them accessible; choose per audience.

## Prerequisites

- [C4 model](c4-model.md) — levels, notation rules, and the order-tracking diagrams redrawn here.
- [Enterprise architecture frameworks](../enterprise-architecture/enterprise-architecture-frameworks.md#archimate)
  — what ArchiMate is for and how it coexists with C4.
- [Trade-offs, principles, ADRs, and architecture governance](trade-offs-principles-adrs-and-architecture-governance.md)
  — a tool choice is a decision worth an ADR.

## The problem this solves

Most organizations do not lack diagrams; they lack diagrams anyone trusts. The kickoff deck shows
a queue removed a year ago, and two diagrams of one system disagree about which service calls
which. Each picture was right on the day it was drawn and was then left behind, because updating
it was a separate chore in a separate tool that nobody reviewed when the code changed.

Tool choice decides much of this. A canvas file in someone's drive has no reviewer; text in the
repository is reviewed in the same pull request as the change; a model that generates every view
cannot disagree with itself. The other half is the reader: a board member, an auditor, a new
developer, and a screen-reader user need different things, and no single tool serves them all.

## What it is

A **diagram tool** turns an architect's knowledge into a picture someone else can read. Tools fall
into three families by **what the source of truth is**:

| Family | Source of truth | Examples on this page | Strength | Weakness |
|---|---|---|---|---|
| **Drawing tools** | The picture: shapes and positions on a canvas | Draw.io (diagrams.net), Lucidchart | Any layout, fast for workshops, easy for non-engineers | Hard to diff and review; each diagram is an island; drifts silently |
| **Diagrams as code** | A text description of one diagram; layout is computed | Mermaid, PlantUML (and C4-PlantUML) | Lives in the repository, reviewed in pull requests, rendered by the build | Limited layout control; still one file per picture, so pictures can disagree |
| **Model-based tools** | A model of elements and relationships; diagrams are views of it | Structurizr; ArchiMate modelling tools | One change updates every view; the model can be queried and checked | Learning curve; the model needs an owner; readers outside the team rarely open the tool |

**ArchiMate** is a **modelling language** from The Open Group, not a tool; tools in all three
families implement it (shape libraries, a PlantUML diagram type, model-based ArchiMate tools).

Adoption is uneven, so maturity labels follow; they are this page's judgment, not a ranking:

| Approach | Maturity (2026-12-17) | Architect's one-line view |
|---|---|---|
| Drawing tools for workshops and one-off pictures | Established | Ideal for thinking together; poor as the long-term record |
| Mermaid in Markdown, rendered by docs sites and code hosts | Established | The lowest-friction diagrams as code; layout is the price |
| PlantUML and C4-PlantUML | Established | Richer notation and layout hints; needs a renderer in the build |
| Model-based C4 (Structurizr DSL) | Maturing | Worth it once several views of one system must agree |
| ArchiMate 3.x modelling tools | Established | The enterprise-architecture repository standard where it is used |
| ArchiMate 4 tool support | Emerging | Specification published April 2026; check each tool's supported version |
| Diagram drafts generated by AI assistants from text or code | Emerging | Useful first drafts; review them like any generated artefact |

## Mental model

Think of three kinds of map. A **napkin sketch** is quick and exact, but nobody updates it when a
road closes. A **route map printed from a list of stops** redraws itself when the list changes, but
you cannot place the stops. A **geographic information system** prints consistent road, cycling, and
flood maps from one dataset, but someone must maintain the dataset and few travellers open it.

**Where the analogy breaks:** travellers check a map against the ground every day; almost nobody
checks a software diagram against the running system. Every family drifts unless something
compares it with reality, and a model can drift as a whole, every view consistently wrong.

## Key terms

| Term | Meaning on this page |
|---|---|
| Diagrams as code | Diagram source written as text, kept in version control, and rendered by a tool |
| Model-based tool | A tool where elements and relationships live in one model and diagrams are views of it |
| View | A diagram generated from a model by choosing scope, elements, and layout |
| Renderer | The program that turns diagram source into an image (in the browser, in the build, or on a server) |
| Drift check | An automated comparison of a diagram or model with a source of truth about the system |
| Text alternative | A short name and a longer description that convey a diagram's content without the image |
| Modelling language | A standard set of element types, relationship types, and notation (ArchiMate, UML) |
| Exchange format | A file format for moving models between tools of the same language |

## How it works

### Draw.io (diagrams.net)

Draw.io is a general drawing tool in the browser or as a desktop app; its site describes the source
as Apache 2.0 licensed, with files kept locally or in your own cloud storage and integrations for
wikis, issue trackers, and code editors. Files are XML, and exported PNG and SVG files can embed the
editable diagram. **Use it for** workshop sketches, operations pictures with provider icons, and
anything whose layout carries meaning. **Watch for** XML diffs no reviewer can read, copies of one
diagram in five pages, and unlabelled icons (the C4 page's "icon soup").

### Lucidchart

Lucidchart is a commercial, browser-based diagramming service built around real-time
collaboration, templates (including C4 examples), shapes linked to spreadsheet data, and some
diagram generation from text; features depend on the plan, so check the vendor's current terms.
**Use it for** design sessions with people who will never open a repository and diagrams fed from
data. **Watch for** diagrams living in a vendor account rather than beside the code, sharing links
that reach too far, and export as the only way to version.

### Mermaid

Mermaid renders diagrams from a Markdown-like text syntax, in the browser with JavaScript or at
build time. It supports flowcharts, sequence, state, entity-relationship, and many other diagram
types, and several code hosts and documentation tools render Mermaid fences directly. This site uses
it for every figure: [ADR-0003](../appendices/adr/adr-0003-diagram-format.md) records why, and why
C4 diagrams here are flowcharts with subgraphs rather than Mermaid's dedicated C4 syntax. **Use it for** diagrams beside prose in Markdown, reviewed with code. **Watch for** layout you
cannot control (split big diagrams), labels that are paragraphs, and the renderer version changing
when a docs theme updates.

### PlantUML and C4-PlantUML

PlantUML is an open-source tool that renders UML and many non-UML diagrams (including an ArchiMate
diagram type) from text; its default layout engine relies on Graphviz as an external program.
**C4-PlantUML** is a library of PlantUML macros (`Person`, `System_Ext`, `Container`,
`ContainerDb`, `ContainerQueue`, `Rel`, `SHOW_LEGEND`) for C4 diagrams; PlantUML also ships a
released copy as its standard library, so `!include <C4/C4_Container>` works without fetching a
remote file. **Use it for** UML (sequence, class, state) and C4 in one notation, with more layout hints than
Mermaid. **Watch for** a Java renderer or rendering server in the build, remote `!include` URLs
that change under you, and public rendering servers that receive your source.

### Structurizr: the C4 model as a model

Structurizr, from the author of the C4 model, treats diagrams as **views of one model**. The
**Structurizr DSL** declares people, software systems, containers, and their relationships once; a
`views` block then asks for context, container, deployment, and other views that select from the
same model. Its documentation lists commands to view workspaces locally, run a server, validate,
and export views to PlantUML, C4-PlantUML, Mermaid, and other formats, and says only the server
needs a licence when run from prebuilt binaries: check the vendor's current terms.

```mermaid
flowchart TB
    DSL["workspace.dsl<br/>one model: people, systems,<br/>containers, relationships"] --> V1["System Context view"]
    DSL --> V2["Container view"]
    DSL --> V3["Deployment view"]
    V2 --> R["Rendered by the tool's<br/>own viewer"]
    V2 --> X["Exported as Mermaid<br/>or C4-PlantUML text"]
    X --> DOCS["Docs build renders<br/>the exported text"]
```

*Figure 1. One model, many views. A container renamed in the model is renamed in every view and every export.*

How to read it: humans edit only the DSL file. Views are queries over it (`include *` in a
container view means this system's containers plus the people and systems connected to them), and
exports let a Mermaid-only docs site publish model-based views.

### ArchiMate: a language, and the tools that speak it

ArchiMate is The Open Group's language for enterprise architecture, from strategy and business to
applications, technology, motivation, and migration. Its purpose beside TOGAF and C4 is on the
[frameworks page](../enterprise-architecture/enterprise-architecture-frameworks.md#archimate); this
section is about tooling.

- **Current version.** The Open Group published the **ArchiMate 4 Specification** (C260) on 27 April
  2026, superseding 3.2. Its publication page lists the main changes: "layer" becomes "domain";
  behaviour elements and collaborations are merged across domains; several elements are removed;
  relationships can carry multiplicity; the framework picture becomes a layered hexagon.
- **Tool support lags a new version.** On 2026-12-17 the open-source Archi tool's site still
  described support for ArchiMate 3.2, and The Open Group's exchange-format page listed resources
  for 3.1 and 3.2 only. Before choosing a tool, check which version it implements, whether it imports
  and exports the Open Group exchange format, and whether The Open Group lists it as certified.
- **Shape libraries are not models.** ArchiMate shapes in a drawing tool do not stop a relationship
  the language forbids and cannot answer "which processes depend on this server?", the question a
  model-based ArchiMate repository exists for.
- **C4 and ArchiMate together.** ArchiMate for the portfolio (capabilities, applications,
  technology, dependencies), C4 for each system's internals, linked from the application component.

### Version control, review, and drift

Diagrams as code exist so that diagrams can be treated like code, with four controls:

1. **Store the source beside what it describes:** the order-tracking container view lives in that
   system's repository. Commit sources, not only images (for drawing tools, the editable file).
2. **Review it in the same pull request** as the change it describes; a template line ("diagrams
   updated, or not affected because ...") is cheap and effective.
3. **Lint it in CI:** does it render, does every box have a label and every line a verb, are there
   orphan boxes (the lab builds this check)? A failed render fails the build.
4. **Check it against reality:** a **drift check** compares the diagram or model with a source that
   knows the truth (deployment manifests, the service catalogue, infrastructure code) and opens a
   ticket for any container present in one and missing from the other.

```mermaid
flowchart TB
    PR["Pull request changes code<br/>and diagram source"] --> LINT["CI: render, notation lint,<br/>link check"]
    LINT --> REV["Human review:<br/>does the picture match the change?"]
    REV --> PUB["Merge: docs build<br/>publishes the diagrams"]
    INV["Manifests, service catalogue,<br/>infrastructure code"] --> DRIFT["Scheduled drift check:<br/>model versus inventory"]
    PUB --> DRIFT
    DRIFT -->|"differences"| TICKET["Ticket to the<br/>owning team"]
```

*Figure 2. Diagrams in the delivery pipeline. Review catches drift at change time; the scheduled check
catches the drift that review missed.*

How to read it: the left path runs on every change; the right path runs on a schedule, because
systems also change without a pull request. Each diagram needs a named owner and a visible "last
reviewed" date. Drawing tools fit badly but not hopelessly: keep the editable file in the
repository and show reviewers rendered before-and-after images.

### Accessibility

A diagram is an image and needs the same care as other content. WCAG 2.2 (a W3C Recommendation)
gives the yardsticks:

- **Text alternative (success criterion 1.1.1).** A short name plus a description conveying the
  same information; for complex images W3C's tutorial recommends a long description nearby. Here
  the caption and "How to read it" paragraph do that, and Mermaid's `accTitle:` and `accDescr`
  statements (used in the worked example) put a title and description into the SVG.
- **Colour is never the only signal (1.4.1).** Pair colour with a border style, a label such as
  "[external system]", or a legend entry.
- **Contrast (1.4.3, 1.4.11).** Text at least 4.5:1 against its background (3:1 for large text);
  lines and shapes needed to understand the diagram at least 3:1. Pale grey arrows often fail.
- **Text size (1.4.4).** Text should survive 200% zoom: prefer SVG to PNG, keep labels short, and
  split a diagram rather than shrink its font. Keep the prose walkthrough in the diagram's order.

### Choosing per audience

| Audience | What they need | Family that fits | Typical output |
|---|---|---|---|
| Executives and sponsors | One picture of scope and value; no technology | Drawing tool or a model view, polished | System Context or capability map in a slide or PDF |
| Delivery teams | Current containers, interfaces, and flows; reviewed with code | Diagrams as code, or model-based for larger systems | Container, dynamic, and sequence diagrams in the repository docs |
| Operations and SRE | Where things run, zones, trust boundaries, dependencies | Model-based deployment views, or drawing tools with provider icons | Deployment diagrams in runbooks |
| Enterprise architects and portfolio boards | Cross-system dependencies, impact analysis | Model-based ArchiMate repository | Viewpoints generated from the model |
| Auditors and security reviewers | Data flows, trust boundaries, evidence of currency | Diagrams as code with history; model-based views | Data-flow and deployment diagrams with review dates |

Most organizations end up with **two or three tools** (a drawing tool for thinking together, code
or a model for the record, an ArchiMate repository for the portfolio), recorded in an ADR.

## Worked example: the AtlasMart order-tracking container view in three notations

The [C4 page's Figure 2](c4-model.md#level-2-container) shows the Order Tracking System's
containers. Here the same view is written three ways, without the Identity Provider and Order
Management System to keep sources short. Technology names are illustrative.

### Mermaid (rendered on this site)

```mermaid
flowchart TB
    accTitle: Container diagram for the Order Tracking System
    accDescr {
        Customers and support agents use the web UI, which calls the Tracking API.
        The API reads the status cache and the event store. Carrier scan events
        enter through the webhook ingestor and an event queue to the event
        processor, which writes the store, invalidates the cache, and triggers
        notifications through the notification worker.
    }
    CUST([Customer])
    AGENT([Support agent])
    LOG["Logistics Vendor Platform<br/>[external system]"]
    NOTIF["Notification Provider<br/>[external system]"]
    subgraph OTS["Order Tracking System"]
        WEB["Tracking Web UI<br/>[JavaScript SPA]"]
        API["Tracking API<br/>[Python, FastAPI]"]
        ING["Webhook Ingestor<br/>[Python]"]
        Q["Event Queue<br/>[managed queue]"]
        PROC["Event Processor<br/>[Python worker]"]
        DB[("Tracking Event Store<br/>[PostgreSQL]")]
        CACHE[("Status Cache<br/>[Redis]")]
        NW["Notification Worker<br/>[Python worker]"]
    end
    CUST -->|"views tracking status<br/>[HTTPS]"| WEB
    AGENT -->|"views order timelines<br/>[HTTPS]"| WEB
    WEB -->|"calls [JSON/HTTPS]"| API
    API -->|"reads status<br/>(cache-aside)"| CACHE
    API -->|"reads events [SQL]"| DB
    LOG -->|"pushes signed scan events<br/>[HTTPS webhook]"| ING
    ING -->|"enqueues event"| Q
    Q -->|"delivers event"| PROC
    PROC -->|"writes event [SQL]"| DB
    PROC -->|"invalidates status"| CACHE
    PROC -->|"requests notification"| NW
    NW -->|"sends email and SMS<br/>[HTTPS]"| NOTIF
    classDef external stroke-dasharray:6 4;
    class LOG,NOTIF external;
```

*Figure 3. Container diagram for the Order Tracking System, from Mermaid source. External systems have
dashed borders and say "[external system]" in their label, so colour carries no meaning.*

How to read it: reads flow from people through the web UI and API to the cache or store; carrier
events flow through the ingestor, queue, and processor to the store, cache, and notifications.
Mermaid knows nothing about C4: "container" and "external" live in labels and one dashed class.

### C4-PlantUML (source only; not rendered on this site)

```text
@startuml
!include <C4/C4_Container>
LAYOUT_TOP_DOWN()
title Container diagram for the Order Tracking System

Person(customer, "Customer", "Wants to know where the order is")
Person(agent, "Support agent", "Answers order questions")
System_Ext(logistics, "Logistics Vendor Platform", "Forwards carrier scan events")
System_Ext(notify, "Notification Provider", "Sends email and SMS")

System_Boundary(ots, "Order Tracking System") {
    Container(web, "Tracking Web UI", "JavaScript SPA", "Tracking page in the account site")
    Container(api, "Tracking API", "Python, FastAPI", "Serves tracking queries")
    Container(ingestor, "Webhook Ingestor", "Python", "Verifies carrier events")
    ContainerQueue(queue, "Event Queue", "Managed queue", "Buffers scan events")
    Container(processor, "Event Processor", "Python worker", "Stores events, updates status")
    ContainerDb(store, "Tracking Event Store", "PostgreSQL", "Scan events and status")
    ContainerDb(cache, "Status Cache", "Redis", "Current status per shipment")
    Container(notifier, "Notification Worker", "Python worker", "Sends notifications")
}

Rel(customer, web, "Views tracking status", "HTTPS")
Rel(agent, web, "Views order timelines", "HTTPS")
Rel(web, api, "Calls", "JSON/HTTPS")
Rel(api, cache, "Reads status (cache-aside)")
Rel(api, store, "Reads events", "SQL")
Rel(logistics, ingestor, "Pushes signed scan events", "HTTPS webhook")
Rel(ingestor, queue, "Enqueues event")
Rel(queue, processor, "Delivers event")
Rel(processor, store, "Writes event", "SQL")
Rel(processor, cache, "Invalidates status")
Rel(processor, notifier, "Requests notification")
Rel(notifier, notify, "Sends email and SMS", "HTTPS")

SHOW_LEGEND()
@enduml
```

Here the notation knows C4: `ContainerDb` and `ContainerQueue` choose shapes, `System_Ext` the
external style, `SHOW_LEGEND()` generates the legend, and technology is a separate argument.

### Structurizr DSL (source only; not rendered on this site)

```text
workspace "AtlasMart order tracking" {
    !identifiers hierarchical

    model {
        customer = person "Customer" "Wants to know where the order is"
        agent = person "Support agent" "Answers order questions"
        logistics = softwareSystem "Logistics Vendor Platform" "Forwards carrier scan events" "External"
        notify = softwareSystem "Notification Provider" "Sends email and SMS" "External"
        ots = softwareSystem "Order Tracking System" {
            web = container "Tracking Web UI" "Tracking page in the account site" "JavaScript SPA"
            api = container "Tracking API" "Serves tracking queries" "Python, FastAPI"
            ingestor = container "Webhook Ingestor" "Verifies carrier events" "Python"
            queue = container "Event Queue" "Buffers scan events" "Managed queue" "Queue"
            processor = container "Event Processor" "Stores events, updates status" "Python worker"
            store = container "Tracking Event Store" "Scan events and status" "PostgreSQL" "Database"
            cache = container "Status Cache" "Current status per shipment" "Redis" "Database"
            notifier = container "Notification Worker" "Sends notifications" "Python worker"
        }

        customer -> ots.web "Views tracking status" "HTTPS"
        agent -> ots.web "Views order timelines" "HTTPS"
        ots.web -> ots.api "Calls" "JSON/HTTPS"
        ots.api -> ots.cache "Reads status (cache-aside)"
        ots.api -> ots.store "Reads events" "SQL"
        logistics -> ots.ingestor "Pushes signed scan events" "HTTPS webhook"
        ots.ingestor -> ots.queue "Enqueues event"
        ots.queue -> ots.processor "Delivers event"
        ots.processor -> ots.store "Writes event" "SQL"
        ots.processor -> ots.cache "Invalidates status"
        ots.processor -> ots.notifier "Requests notification"
        ots.notifier -> notify "Sends email and SMS" "HTTPS"
    }

    views {
        container ots "Containers" "Container diagram for the Order Tracking System" {
            include *
            autoLayout tb
        }
        styles {
            element "External" {
                border dashed
            }
            element "Database" {
                shape Cylinder
            }
            element "Queue" {
                shape Pipe
            }
        }
    }
}
```

Here the file is a model first: elements and relationships make no reference to a picture, the
container view is three lines that select from them, and tags become shapes through styles.

### Comparing the sources

The three sources above were saved as files and measured for this page (counts include blank
lines; the Mermaid count includes the eight accessibility lines):

| Property | Mermaid | C4-PlantUML | Structurizr DSL |
|---|---|---|---|
| Lines / characters | 37 / 1,690 | 36 / 1,709 | 51 / 2,345 |
| Knows C4 element types | No: meaning lives in labels and a class | Yes: macros per element type | Yes: model element types plus tags |
| Legend | Written by hand (here, in the caption) | Generated by `SHOW_LEGEND()` | Generated by the tool's viewer |
| Renders where | Browser or docs build; this site | PlantUML renderer (Java, Graphviz or its port) | Structurizr tooling, or exported to Mermaid or PlantUML |
| Rename "Event Processor" | 1 line here, plus every other diagram that shows it | 1 line here, plus every other diagram that shows it | 1 line; every view and export follows |
| Add a System Context view | A new diagram restating 5 elements and their relationships | A new diagram restating them, with `C4_Context` | About 4 lines: `systemContext ots { include * autoLayout tb }` on separate lines |

What the comparison says: for **one** view the sources are similar, and Structurizr's is longest
because it states a model and a view separately. The model pays back from the **second** view:
context, deployment, and dynamic views would each restate the elements in Mermaid or PlantUML, and
every restatement is a place for drift. For order tracking (two or three views, a Mermaid-only docs
site) plain Mermaid stays the default, as ADR-0003 records; several systems with three views each
would justify a Structurizr model exporting Mermaid.

## Real-world architecture example

A common shape in an organization with an enterprise-architecture team:

- **Per system:** a `docs/` folder with Markdown, Mermaid (or a Structurizr workspace exporting
  Mermaid), ADRs, and runbooks; CI renders and lints diagrams and fails on broken renders.
- **Across systems:** an ArchiMate repository owned by enterprise architects, each application
  component linking to the system's C4 documentation; portfolio views are generated, not drawn.
- **For thinking:** a whiteboard or drawing tool, with a rule that a workshop diagram becomes code
  (or is deleted) within a week.
- **Controls:** owners and review dates on diagram pages, a quarterly drift check, and an ADR per
  tool choice, like this site's [ADR-0003](../appendices/adr/adr-0003-diagram-format.md).

## Design choices and trade-offs

| Choice | Favour when | Avoid when |
|---|---|---|
| Drawing tool as the record | Layout carries meaning; audience edits it; few changes a year | The diagram describes software that changes monthly |
| Mermaid in Markdown | Docs live with code; one or two views per system; zero build dependencies | You need precise layout or many consistent views |
| PlantUML / C4-PlantUML | UML and C4 in one notation; layout hints matter | Nobody will run a renderer in CI; rendering must work on a code host without plugins |
| Structurizr model | Several views per system must agree; you want to export to other formats | One diagram per system; nobody will own the model |
| ArchiMate repository | Enterprise portfolio, impact analysis, many architects | Engineer audiences and a small portfolio; C4 suffices |
| One tool for everything | Very small organization | Diverse audiences: forcing executives into a repository or engineers into a slide tool fails |

## Failure modes and anti-patterns

- **The orphaned canvas:** a drawing in the drive of someone who left. Prevent: source in the
  repository, a named owner, a review date on the page.
- **Copy-paste views:** one container restated in six diagrams, renamed in four. Detect: drift
  check. Prevent: fewer diagrams, or a model.
- **Unreviewable diffs:** canvas XML approved unseen. Prevent: before-and-after renders, or text.
- **The model nobody reads.** Prevent: publish generated views where readers already are.
- **Layout fighting:** hours nudging computed layout. Prevent: split the diagram, or draw it.
- **Notation without semantics:** ArchiMate shapes used decoratively. Prevent: a validating tool,
  or plain C4 boxes and labelled lines.
- **Inaccessible diagrams:** colour-only meaning, tiny PNG text. Prevent: the checklist above in
  the pull-request template.

## Security considerations

- **Diagrams are reconnaissance.** Real hostnames, address ranges, and account identifiers belong
  in restricted views only ([C4 page](c4-model.md#security-considerations)).
- **Where the source goes.** A rendering service receives the diagram source; some public PlantUML
  servers take the encoded source in the URL itself, so it can end up in logs and browser history.
  Render internal diagrams in CI or on a self-hosted renderer.
- **Supply chain.** Remote `!include` URLs and CDN-loaded renderers change without review: pin
  versions and prefer bundled libraries (ADR-0003 notes this site's CDN-loaded Mermaid).
- **SaaS sharing.** Hosted drawing tools hold diagrams in a vendor account; check data residency,
  retention, and who can follow a sharing link. Classify diagrams like the documents they are.

## Performance, reliability, and cost

- **Build and reliability.** Client-side Mermaid costs the reader's browser a little; build-time
  rendering costs CI minutes and a renderer to run. A failed render is a broken page: fail the build.
- **Cost.** Licences change: check the vendor's current terms. The larger cost is people's time; an
  unmaintained diagram costs more in confusion than any licence.

## Hands-on lab: lint a Mermaid flowchart

Diagrams as code can be linted like code. This mini-lab parses a subset of Mermaid flowchart syntax
with the Python standard library (Python 3.14.7) and reports **labelled nodes with no edges** (an
orphan box) and **edges to nodes never labelled** (usually a typo: Mermaid silently draws a new box
named after the misspelled ID). Invisible `~~~` links only steer layout, so they are not edges.

1. Save the script as `mermaid_lint.py` and run `python3 mermaid_lint.py` to lint the sample.
2. Fix the sample (two changes) and run it again until it prints `OK`.
3. Run it on a page: `python3 mermaid_lint.py docs/industry-architectures/e-commerce.md`, and decide
   whether each finding is a mistake or a deliberate choice.

```python
"""Lint Mermaid flowcharts: labelled nodes without edges, and edges to unlabelled nodes."""
import re
import sys

SAMPLE = """flowchart TB
    CUST([Customer])
    subgraph OTS[Order Tracking System]
        API["Tracking API"]
        ING["Webhook Ingestor"]
        PROC["Event Processor"]
        DB[("Tracking Event Store")]
        NW["Notification Worker"]
    end
    CUST -->|HTTPS| API
    API -->|reads| DB
    ING -->|enqueues| PROCS
    PROC -->|writes| DB
    API ~~~ NW
"""
SKIP = ("flowchart", "graph", "subgraph", "classDef", "class ", "style", "linkStyle",
        "click", "direction", "accTitle", "accDescr", "%%")
LINK = re.compile(r"\s*(~~~|-\.->|-->|==>|---)\s*")
NODE = re.compile(r"^([A-Za-z0-9_]+)(.*)$")


def lint(name, source):
    labelled, edges, in_descr = {}, [], False
    for n, raw in enumerate(source.splitlines(), 1):
        if in_descr or re.match(r"\s*accDescr\s*\{", raw):     # multi-line description
            in_descr = "}" not in raw
            continue
        line = re.sub(r'"[^"]*"', '""', raw.strip().rstrip(";"))  # hide quoted labels
        line = re.sub(r"\|[^|]*\|", "", line)                      # drop edge labels
        if not line or line == "end" or line.startswith(SKIP):
            continue
        parts = LINK.split(line)                    # node, link, node, link, node ...
        groups = []
        for segment in parts[0::2]:
            found = [m for m in (NODE.match(t.strip()) for t in segment.split("&")) if m]
            for m in found:
                if m.group(2).strip():              # a shape means the node has a label
                    labelled.setdefault(m.group(1), n)
            groups.append([m.group(1) for m in found])
        for left, op, right in zip(groups, parts[1::2], groups[1:]):
            if op != "~~~":                         # invisible links only steer layout
                edges += [(n, a, op, b) for a in left for b in right]
    linked = {x for _, a, _, b in edges for x in (a, b)}
    findings = [(n, f"edge {a} {op} {b} uses unlabelled node(s): "
                 + ", ".join(x for x in (a, b) if x not in labelled))
                for n, a, op, b in edges if a not in labelled or b not in labelled]
    findings += [(n, f"node {x} has no edges") for x, n in labelled.items() if x not in linked]
    print(f"{name}: {len(labelled)} labelled nodes, {len(edges)} edges")
    for n, text in sorted(findings) or [(0, "OK")]:
        print(f"  line {n}: {text}" if n else f"  {text}")
    return len(findings)


if __name__ == "__main__":
    sources = [("sample", SAMPLE)] if len(sys.argv) == 1 else []
    for path in sys.argv[1:]:
        text = open(path, encoding="utf-8").read()
        blocks = re.findall(r"^\s*```mermaid\n(.*?)^\s*```", text, flags=re.S | re.M)
        sources += [(f"{path.rsplit('/', 1)[-1]} mermaid block {i}", block)
                    for i, block in enumerate(blocks, 1)
                    if block.strip().startswith(("flowchart", "graph"))]
    sys.exit(1 if sum(lint(name, source) for name, source in sources) else 0)
```

Output of steps 1 and 3, as run for this page (line numbers count from the first line inside each
fence):

```text
sample: 6 labelled nodes, 4 edges
  line 8: node NW has no edges
  line 12: edge ING --> PROCS uses unlabelled node(s): PROCS
e-commerce.md mermaid block 1: 14 labelled nodes, 10 edges
  line 6: node REC has no edges
  line 20: node CUST has no edges
  line 21: node NTF has no edges
e-commerce.md mermaid block 2: 8 labelled nodes, 8 edges
  OK
```

??? question "Hint: reading the findings"
    `PROCS` is a typo for `PROC`: Mermaid would draw an extra box and leave the Event Processor with
    no incoming edge. `NW` has only an invisible link, so it floats with no stated relationship. On
    the e-commerce page, recommendations, customers, and notifications sit in the capability map
    but in none of the drawn flows: deliberate there, so a real lint needs an allowlist for
    intentional orphans. This page's three figures lint clean. Not handled: `A -- text --> B` edges
    and arrows that point at a subgraph.

## Knowledge check

1. Name the three tool families and, for each, the source of truth.

    ??? success "Answer"
        Drawing tools: the picture (shapes and positions). Diagrams as code: a text description of
        one diagram, with computed layout. Model-based tools: a model of elements and relationships
        from which diagrams are generated as views.

2. Why is the Structurizr source in the worked example the longest, and when does it pay back?

    ??? success "Answer"
        It declares a model and then a view that selects from it. From the second view on, each view
        reuses the model instead of restating elements, and a rename happens once.

3. Is ArchiMate a tool? What is its current version, and what would you check before choosing a
   tool for it?

    ??? success "Answer"
        No, it is a modelling language from The Open Group; the ArchiMate 4 Specification was
        published on 27 April 2026. Check the version the tool implements, Open Group exchange-format
        import and export, validation of relationships against the language, and certification.

4. List four controls that keep diagrams from drifting.

    ??? success "Answer"
        Source stored beside the code; review in the same pull request as the change; CI that
        renders and lints; a scheduled drift check against an inventory. An owner and a "last
        reviewed" date support all four.

5. A container diagram marks external systems in red only. Which WCAG criterion does that fail, and
   how do you fix it?

    ??? success "Answer"
        1.4.1 Use of Color. Add a second cue (a dashed border, "[external system]" in the label, a
        legend entry) and check contrast: 4.5:1 for text, 3:1 for lines and shapes.

6. Why might rendering internal diagrams on a public PlantUML server be a security problem?

    ??? success "Answer"
        The server receives the source, sometimes encoded in the URL, so hostnames, data flows, and
        trust boundaries can reach third-party logs and browser history. Render in CI or self-host.

7. What does the Mermaid version of Figure 3 rely on to show that a box is a container or external?

    ??? success "Answer"
        Labels ("[Python worker]", "[external system]"), hand-chosen shapes, and one class that
        dashes external borders. Flowcharts have no C4 semantics, so consistency is the author's job.

## Architecture discussion questions

1. AtlasMart's enterprise architects want every team's containers in the central ArchiMate
   repository; the order-tracking team keeps Mermaid in its repository. Avoid two sources of truth.
2. Your organization licenses a hosted drawing tool, and engineers keep Mermaid in repositories.
   Which diagrams belong in which, and what would make you move a diagram from one to the other?
3. Design a drift check for the Order Tracking System's container view. What is the source of
   truth for "containers that exist", and what happens when the check fails?

## Summary

Diagram tools come in three families: drawing tools (the picture is the truth), diagrams as code (a
text file is), and model-based tools (one model generates many views). Draw.io and Lucidchart suit
workshops and layout-heavy pictures; Mermaid and PlantUML suit diagrams reviewed with code;
Structurizr earns its extra lines once several views must agree. ArchiMate is a language, at version
4 since April 2026; check tool support per tool. Keep sources with the code, review, lint, check
against reality, make diagrams accessible, and choose two or three tools per audience in an ADR.

## Related topics

- **Before:** [C4 model](c4-model.md);
  [Enterprise architecture frameworks](../enterprise-architecture/enterprise-architecture-frameworks.md)
- **Alongside:** [Trade-offs, principles, ADRs, and architecture governance](trade-offs-principles-adrs-and-architecture-governance.md);
  [DevOps lifecycle and source control](../devops-and-platform-engineering/devops-lifecycle-and-source-control.md);
  [Enterprise architecture practice](../enterprise-architecture/enterprise-architecture-practice.md);
  [ADR-0003: diagram format](../appendices/adr/adr-0003-diagram-format.md)
- **Next:** [Capacity estimation](../performance-and-scalability/capacity-estimation.md);
  [Security principles and threat modeling](../security-architecture/security-principles-and-threat-modeling.md)

## References

| Source | Type | Checked |
|---|---|---|
| The Open Group, [ArchiMate 4 Specification (C260)](https://publications.opengroup.org/standards/archimate/c260) and [announcement](https://www.opengroup.org/The-Open-Group-Announces-ArchiMate%C2%AE-4-Specification) | Standard publisher | 2026-12-17 |
| The Open Group, [ArchiMate Model Exchange File Format](https://www.opengroup.org/xsd/archimate/) | Standard (exchange format) | 2026-12-17 |
| [Archi](https://www.archimatetool.com/) | Open-source ArchiMate tool (site states supported version) | 2026-12-17 |
| [Structurizr documentation](https://docs.structurizr.com/), [DSL language reference](https://docs.structurizr.com/dsl/language), and [identifiers](https://docs.structurizr.com/dsl/identifiers) | Official tool documentation | 2026-12-17 |
| [C4-PlantUML](https://github.com/plantuml-stdlib/C4-PlantUML) | Open-source project documentation | 2026-12-17 |
| [PlantUML](https://plantuml.com/) | Official tool documentation | 2026-12-17 |
| [Mermaid flowchart syntax](https://mermaid.js.org/syntax/flowchart.html) and [C4 syntax](https://mermaid.js.org/syntax/c4.html) | Official tool documentation | 2026-12-17 |
| [draw.io](https://www.drawio.com/) and [source repository](https://github.com/jgraph/drawio) | Official site and repository | 2026-12-17 |
| [Lucidchart](https://www.lucidchart.com/) | Vendor site | 2026-12-17 |
| [The C4 model](https://c4model.com/) | Primary documentation of the model | 2026-12-17 |
| W3C, [Web Content Accessibility Guidelines (WCAG) 2.2](https://www.w3.org/TR/WCAG22/) | Standard (W3C Recommendation, 12 December 2024) | 2026-12-17 |
| W3C WAI, [Complex images tutorial](https://www.w3.org/WAI/tutorials/images/complex/) | Official guidance | 2026-12-17 |

## Review notes

- Canonical page for D01-T09. In depth: the three families, Mermaid, C4-PlantUML, and Structurizr
  DSL (measured worked example), review and drift, accessibility, choice per audience. Shorter:
  Draw.io and Lucidchart (from their own sites, unranked), ArchiMate tooling. Notation stays on C4.
- Checks on 2026-12-17: ArchiMate 4 (C260, 27 April 2026, superseding 3.2) and its change list on
  The Open Group's publication page (its overview page still says 3.1; the exchange-format page
  lists 3.1/3.2 only); Archi's site states 3.2 support; draw.io (Apache 2.0), Lucidchart, and
  Structurizr (commands, exports, server licence) described from their own sites; C4-PlantUML
  macros and the `<C4/...>` include from its README; WCAG 2.2 criteria 1.1.1, 1.4.1, 1.4.3, 1.4.4,
  1.4.11. External links returned HTTP 200.
- `accTitle` / `accDescr` confirmed in Mermaid's repository test diagrams (its old accessibility
  page returns 404, so it is not cited); Figure 3 was not render-checked in a browser: confirm.
  Mermaid's C4 page no longer says "experimental"; the C4 page and ADR-0003 still do.
- PlantUML and Structurizr sources not rendered (no renderer available); syntax follows their
  references; size counts measured from the sources shown. No new AtlasMart numbers. Lab run with
  `.venv/bin/python` (Python 3.14.7).
