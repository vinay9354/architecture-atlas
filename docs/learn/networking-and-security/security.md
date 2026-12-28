---
title: "Security architecture and cybersecurity"
description: "Security is a property of the whole design, not a layer added at the end: threat modeling, identity, network, application, data, supply chain, operations, compliance."
---

Security is a property of the whole design, not a layer added at the end. This section covers
principles and threat modeling, identity and access management (OAuth 2.0, OIDC, SAML, RBAC/ABAC,
workload identity), network and application security, data protection and privacy, infrastructure
and supply-chain security, security operations, and the compliance frameworks that architects must
design for. Attacks are described so you can defend against them.

## What you will learn here

- Model threats with STRIDE and attack trees and derive controls
- Design authentication and authorization for users, services, and machines
- Place network and application controls at the right trust boundaries
- Protect data at rest, in transit, and in use, and manage keys and secrets
- Map a design to compliance requirements and know what evidence auditors need

**Prerequisites:** [Networking](./networking.md), [Application and API architecture](../software-and-apis/apis-and-integration.md).

## Lessons

- [Security principles and threat modeling](./threat-modeling.md): the principles behind secure designs (CIA, defense in depth, least privilege, Zero Trust) and a repeatable threat modeling method with STRIDE, attack trees, and risk ratings.
- [Identity and access management](./identity-and-access-management.md): who is calling and what they may do: authentication, authorization models, federation, MFA, OAuth 2.0 and OIDC, JWT validation, workload identity, privileged access, and access governance.
- [Network security architecture](./network-security.md): where network controls go and what each can and cannot stop: segmentation, firewalls, WAF, DDoS, IDS/IPS, ZTNA, private connectivity, egress and DNS security, TLS and mTLS.
- [Application security](./application-security.md): building software that resists attack: the secure SDLC, the OWASP Top 10 and API Top 10, injection, XSS, CSRF, SSRF, broken access control, and where SAST, DAST, SCA, and fuzzing fit.
- [Data security and privacy](./data-security-and-privacy.md): protecting data wherever it lives: classification, encryption and envelope encryption with a KMS, keys and secrets, tokenization and pseudonymization, DLP, residency, and retention and deletion.
- [Infrastructure and supply-chain security](./infrastructure-and-supply-chain-security.md): securing what software runs on and how it gets there: host to Kubernetes layers, CSPM, CWPP, CIEM, risk-based patching, SBOMs, SLSA, signing, provenance, and admission policy.
- [Security operations](./security-operations.md): how an organization sees and answers attacks: log sources and the detection pipeline, SIEM and SOAR, detection engineering, incident response, forensics, and ransomware-ready recovery.
- [Compliance and regulatory frameworks](./compliance.md): what ISO 27001, SOC 2, PCI DSS, HIPAA, GDPR, India's DPDP Act, NIST CSF and SP 800-53, CIS, and FedRAMP are, who issues them, and what an architect changes because of them.
