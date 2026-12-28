---
title: Networking and security
description: How data travels between machines, and how to protect it, the machines and the people behind them.
---

Start with [what happens when you open a web page](./opening-a-web-page.mdx): it touches names, connections and encryption, and
the other networking lessons go deeper into each. The security lessons start with the attacker's view and end with the
law.

## How data travels

- [What happens when you open a web page](./opening-a-web-page.mdx): follow one request from the address bar to the database and back, see where the time goes, and learn to tell which stop is broken.
- [How DNS works](./how-dns-works.mdx): how a name becomes an address, why a changed record takes time to reach everyone, and how to move a service without losing visitors.
- [How TCP works](./how-tcp-works.mdx): how a connection is opened, how lost packets are repaired, and why a new connection starts slowly even on a fast line.
- [TLS and QUIC](./tls-and-quic.mdx): how a connection becomes private, what a certificate proves, why certificates must renew themselves, and what QUIC and HTTP/3 change.
- [Choosing a protocol](./protocols.mdx): which protocol fits which conversation, when the HTTP version matters, what gRPC gives and demands, and when plain HTTP is the better choice.

## Networks

- [IP addresses, subnets and routes](./ip-routing-and-dns.mdx): how to read an address range such as 10.0.16.0/20, how a packet finds its way from one network to the next, and what NAT does and does not do.
- [Planning a cloud network](./cloud-network-plan.mdx): how to divide an address range over environments, zones and tiers, which routes each subnet needs, and how private endpoints and private DNS keep traffic inside.
- [Bringing users to a healthy region](./load-balancing-and-traffic-flow.mdx): how traffic reaches a service that runs in several zones and regions, what DNS steering and anycast do differently, and how to move users away from trouble.
- [Surviving a flood of traffic (DDoS)](./ddos-defense.mdx): what a denial-of-service attack uses up, which layer of your system can stop which kind, and what to prepare so that your real users still get through.
- [Connecting an office to the cloud](./hybrid-connectivity.mdx): when a VPN is enough and when you need a dedicated line, how routes switch over when a path fails, and why small requests work while large ones hang.
- [Connecting many networks](./connecting-many-networks.mdx): when a direct link between two networks is enough, how a transit hub joins dozens of them, and how its route tables keep production and test apart.
- [Firewalls and segmentation](./network-security.mdx): how to divide a network so that one hacked machine stays one hacked machine, how firewall rules remember connections, and why traffic going out matters too.
- [Zero trust networks](./zero-trust-networks.mdx): why being inside the company network should prove nothing, how an access service checks person and device for each application, and how to move there step by step.

## Who may do what

- [Identity and access management](./identity-and-access-management.mdx): who are you, what may you do, and when does that end? Roles and attributes, the check that only your service can make, sessions and tokens, and identities for services.
- [OAuth 2.0 and OpenID Connect](./oauth-and-openid-connect.mdx): how an app gets access to your data without your password, how “Log in with” works, what is inside a token, and which checks an API must make before it believes one.
- [Passkeys](./passkeys.mdx): how a login without a password works, why a fake page gets nothing from it, what happens when a phone is lost, and how to add passkeys to an application step by step.

## Build secure systems

- [Principles of secure design](./secure-design-principles.mdx): six old rules that make a system safer before anyone has thought of a particular attack, and what they cost when you apply them.
- [Threat modeling](./threat-modeling.mdx): how to find the weak points of a design at the whiteboard with one diagram and six questions, and how to decide which of them deserve work.
- [Application security](./application-security.mdx): why a valid login is not permission, how input turns into a command, and which design habits and tests keep both mistakes out of your software.
- [XSS, CSRF and SSRF: attacks through browsers and URLs](./attacks-through-browsers-and-urls.mdx): how an attacker borrows the trust of a user's browser or of your own server, and the defense that belongs to each case.
- [Data security and privacy](./data-security-and-privacy.mdx): how to find every copy of personal data, keep less of it, make it less revealing, and delete it so that it stays deleted.
- [Encryption and keys](./encryption-and-keys.mdx): what encryption at each layer protects against, how envelope encryption works with a key service, and how to rotate keys and handle passwords.
- [Moving to post-quantum cryptography](./post-quantum-cryptography.mdx): why data that is encrypted today can be read in the future, which new standards exist, and how to find and replace the cryptography in your systems.
- [Software supply-chain security](./infrastructure-and-supply-chain-security.mdx): how to know what is inside your software, where it was built and by whom, and how a cluster can refuse everything that you did not build yourself.
- [Finding and fixing weaknesses](./vulnerability-management.mdx): how to find unsafe settings, outdated software and excessive rights, and how to decide which of hundreds of findings must be fixed first.

## Run them, and prove it

- [Detecting attacks](./security-operations.mdx): which logs show an attack, how to keep them out of the attacker's reach, and how to write alarms that people still read after a month.
- [Responding to a security incident](./security-incident-response.mdx): what to do in the first hours after a break-in, how to stop an attacker without destroying the evidence, and how to come back from ransomware.
- [Compliance for architects](./compliance.mdx): how laws, contracts and standards differ, which ones shape a design most, and how one well-built control can satisfy many of them.
- [What privacy law changes in a design](./privacy-law-in-a-design.mdx): how the European data protection law and similar laws turn into tables, jobs and interfaces, from the purpose of each field to a request for deletion.
