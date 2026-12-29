---
title: "Glossary: security operations, supply chain, and compliance"
description: "25 terms, each with one short definition."
sidebar_label: "Security operations, supply chain, and compliance"
sidebar_position: 21
---

## SBOM (software bill of materials)

A machine-readable list of the components in an artifact, with versions and identifiers.

## Provenance

Verifiable metadata, produced by the build platform, about how an artifact was built (source, builder, inputs).

## Artifact signing

A cryptographic signature over an artifact's digest that lets consumers verify who produced it and that it is unchanged.

## SLSA (Supply-chain Levels for Software Artifacts)

An OpenSSF framework of tracks and levels for software supply-chain integrity.

## CSPM / CWPP / CIEM

Continuous checks of cloud configuration, workload security, and cloud entitlements.

## KEV (Known Exploited Vulnerabilities catalog)

CISA's catalogue of vulnerabilities with evidence of exploitation in the wild.

## SIEM (security information and event management)

A central store and analytics engine for security events that produces alerts.

## SOAR (security orchestration, automation, and response)

Workflow automation that runs response playbooks on alerts.

## Detection rule

A versioned query that turns matching events into an alert with a severity and an owner.

## Playbook

A documented, often partly automated, sequence of response steps for one alert or incident type.

## Threat intelligence

Evidence-based knowledge about adversaries, their methods, and indicators, used to guide detection and response.

## IOC / TTP

Observable artifacts tied to malicious activity / how an adversary operates.

## Chain of custody

A record of who collected and handled each piece of evidence, when, and how its integrity was protected.

## Immutable backup

A backup that cannot be changed or deleted before its retention ends, even by an administrator.

## Compliance

Showing, with evidence an outsider accepts, that an organization meets a defined set of external requirements.

## Control (security)

A safeguard or practice that addresses a risk or requirement, with an owner and a way to test it.

## Control mapping

A table linking each internal control to the framework requirements it helps satisfy.

## Attestation report

An independent practitioner's opinion on a described system and its controls, such as a SOC 2 report.

## Data controller / data fiduciary

The party that decides why and how personal data is processed (GDPR / India DPDP term).

## DPIA (data protection impact assessment)

A documented assessment of risks to individuals, done before high-risk processing.

## Cardholder data environment (CDE)

People, processes, and systems that store, process, or transmit card data, plus connected systems.

## Data residency

Where data is stored, processed, and accessed from; a design choice sometimes required by law, contract, or policy.

## Write-once retention (WORM)

Storage that blocks overwriting or deleting an object until its retention period ends; in compliance mode not even administrators can shorten it.

## Ransomware

An attack that encrypts the victim's data and demands money, often after copying the data and searching for the backups. See [Responding to a security incident](../learn/networking-and-security/security-incident-response.mdx).

## MITRE ATT&CK

A public collection of the methods that real attackers use, which helps to find gaps in detection. See [Detecting attacks](../learn/networking-and-security/security-operations.mdx).
