---
title: "Glossary: diagrams and documentation"
description: "7 terms, each with one short definition."
sidebar_label: "Diagrams and documentation"
sidebar_position: 37
---

## C4 model

A set of four zoom levels for describing software architecture: System Context, Container,
Component, and Code, plus supplementary System Landscape, Dynamic, and Deployment diagrams.

## Container (C4)

A separately deployable or runnable unit that executes code or stores data: a web application, an
API service, a database, a message broker, a mobile app. Not the same as a Docker container,
although a Docker container often hosts one.

## Component (C4)

A grouping of related functionality inside a container with a well-defined interface, for example
a module or a set of classes.

## System context diagram

The C4 Level 1 diagram: the system as one box, the people who use it, and the external systems it
talks to.

## Deployment diagram

Shows where containers run at runtime: regions, zones, networks, hosts, and the infrastructure
around them.

## Trust boundary

A line in a diagram across which the level of trust changes, for example between the internet
and a private network, or between tenants. Controls (authentication, validation, encryption) belong
at trust boundaries.

## Mermaid

A text syntax for diagrams rendered in the browser; the default diagram format in this repository.
