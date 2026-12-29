---
title: "Glossary: security principles, identity, and data protection"
description: "48 terms, each with one short definition."
sidebar_label: "Security principles, identity, and data protection"
sidebar_position: 20
---

## CIA triad

Confidentiality, integrity, availability, the three properties security controls protect.

## Defense in depth

Layering independent controls so one failing control does not mean a breach.

## Least privilege

Each identity gets only the access its task needs, for only as long as needed.

## Zero Trust

No implicit trust from network location; every request authenticated and authorized against dynamic policy.

## STRIDE

Six threat categories (spoofing, tampering, repudiation, information disclosure, denial of service, elevation of privilege), each violating one security property.

## Identity provider (IdP)

The service that authenticates users and issues signed assertions or tokens about them to applications.

## OAuth 2.0

A framework that issues a client a limited access token for an API, on behalf of a user or itself.

## OpenID Connect (OIDC)

An identity layer on OAuth 2.0 adding an ID token that tells the client who signed in.

## JSON Web Token (JWT)

A compact signed set of claims (issuer, audience, subject, expiry) the recipient must verify before trusting.

## PKCE (Proof Key for Code Exchange)

A one-time secret whose hash accompanies the authorization request so a stolen code cannot be redeemed without it.

## Phishing-resistant MFA

Authentication whose cryptographic response is bound to the genuine site's origin.

## Workload identity

A short-lived credential the platform issues to a running workload instead of a stored key.

## Just-in-time (JIT) access

Privileged rights granted on approved request for a short window, then removed automatically.

## SQL injection

Input that becomes part of a SQL statement's text, so the database runs it as code.

## Cross-site scripting (XSS)

Attacker-supplied script that runs in another user's browser with that user's session.

## Cross-site request forgery (CSRF)

A hostile site gets the victim's browser to send a request the target accepts because cookies are attached automatically.

## Server-side request forgery (SSRF)

The server is tricked into requesting a destination the attacker chooses, often an internal one.

## BOLA (broken object level authorization)

Broken object level authorization; an API acts on an object without checking the caller may access it.

## SAST (static application security testing)

Static application security testing; analyzes source or bytecode without running it.

## DAST (dynamic application security testing)

Dynamic application security testing; probes the running application from outside.

## SCA (software composition analysis)

Software composition analysis; inventories third-party components and matches known vulnerabilities and licenses.

## Data classification

Giving each data element a sensitivity level that decides its handling rules.

## Envelope encryption

Data encrypted with a data key that is itself encrypted by a key-encryption key that never leaves the KMS.

## Key management service (KMS)

A managed service that creates, stores, and uses keys without exposing root keys, with access policies and audit logs.

## HSM (hardware security module)

Tamper-resistant hardware that generates and uses keys so they never leave it in plaintext.

## Tokenization

Replacing a sensitive value with a random token, the mapping held in a separate protected vault.

## Pseudonymization

Processing personal data so it cannot be linked to a person without separately kept extra information.

## Anonymization

Irreversibly removing the ability to identify a person by any means reasonably likely to be used.

## Crypto-shredding

Making data unreadable everywhere, backups included, by destroying its encryption key.

## Policy enforcement point (PEP)

The component in front of a resource (proxy, gateway, or sidecar) that lets a request through only when a policy decision allows it.

## Policy decision point (PDP)

The logic that evaluates identity, device, and context signals against policy and returns allow or deny.

## Identity-aware proxy

A reverse proxy that authenticates the user through single sign-on and checks device state before forwarding a request to one application.

## Device posture

A device's security state (managed or not, patch level, encryption, endpoint protection), used as an input to access decisions.

## Sender-constrained token

An access token bound to a key the client holds (mTLS certificate binding or DPoP), so a stolen copy is useless without that key.

## Break-glass access

A few sealed emergency identities that work outside the normal sign-in path, are used only in a declared emergency, alert on every use, and are rotated afterwards.

## Separation of duties

Splitting change, approval, and oversight of a control between different people, so no single person can both act and hide the act.

## Access package

A bundle of group memberships and application rights for one purpose, with an approver, an expiry, and a renewal rule.

## SCIM (System for Cross-domain Identity Management)

A standard protocol (RFC 7643 and RFC 7644) that an identity provider uses to create, update, and remove user accounts in other applications.

## Authentication / authorization

Finding out who is calling / deciding whether that caller may do this particular thing. See [Identity and access management](../learn/networking-and-security/identity-and-access-management.mdx).

## RBAC / ABAC

Role-based access control gives rights to jobs, such as "support". Attribute-based access control decides with conditions, such as the country of the user and of the order. See [Identity and access management](../learn/networking-and-security/identity-and-access-management.mdx).

## Multi-factor authentication (MFA)

Signing in with two different kinds of proof, for example something you know and something you have. See [Identity and access management](../learn/networking-and-security/identity-and-access-management.mdx).

## Passkey

A key pair that replaces the password for one website: the private key stays with the user, and the site stores only the public key. See [Passkeys](../learn/networking-and-security/passkeys.mdx).

## Access token

A text that a client sends with each request to an API. It is limited to certain actions, one API, and a short time. See [OAuth 2.0 and OpenID Connect](../learn/networking-and-security/oauth-and-openid-connect.mdx).

## Refresh token

A longer-lived token that a client shows only to the login service in order to get new access tokens. See [OAuth 2.0 and OpenID Connect](../learn/networking-and-security/oauth-and-openid-connect.mdx).

## ID token

The OpenID Connect token that tells the client who signed in and when. It is not meant for calling an API. See [OAuth 2.0 and OpenID Connect](../learn/networking-and-security/oauth-and-openid-connect.mdx).

## Certificate / certificate authority (CA)

A signed statement that a name belongs to a public key / the organization that checks control of the name and signs the statement. See [TLS and QUIC](../learn/networking-and-security/tls-and-quic.mdx).

## Secrets manager

A service that stores passwords and keys encrypted and hands them only to programs with the right identity. See [Encryption and keys](../learn/networking-and-security/encryption-and-keys.mdx).

## Post-quantum cryptography (PQC)

Encryption and signature methods that run on ordinary computers and are believed to resist attacks by quantum computers. See [Moving to post-quantum cryptography](../learn/networking-and-security/post-quantum-cryptography.mdx).
