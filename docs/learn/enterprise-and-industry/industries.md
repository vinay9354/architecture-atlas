---
title: "Industry-specific solution architectures"
description: "Industries share building blocks but differ in what is hard: e-commerce, finance, healthcare, media, IoT, logistics, enterprise applications, and more."
---

Industries share building blocks but differ in what is hard. E-commerce lives with flash-sale
traffic; banking with ledgers, reconciliation, and audit; healthcare with HL7/FHIR interoperability and
patient privacy; media with transcoding and global delivery; IoT with device identity and intermittent
connectivity; logistics with real-time location and optimization. This section shows reference shapes
for each, with fictionalized scenarios.

## What you will learn here

- Identify the defining non-functional requirements of each industry
- Recognize standard integration patterns and protocols per industry
- Adapt generic reference architectures to industry constraints

**Prerequisites:** Most of the Architecture, Data, and Cloud sections.

## Lessons

- [E-commerce architecture](./e-commerce.md): a reference architecture for online retail: bounded contexts, search versus the catalogue store, price and promotion calculation, inventory reservation, orchestrated checkout, and peak readiness.
- [Banking and finance](./banking-and-finance.md): reference architecture for banks and payment firms: core banking, double-entry ledgers, payment rails and ISO 20022, reconciliation, risk, market data, audit, compliance, HA.
- [Healthcare architecture](./healthcare.md): EHR integration with HL7 v2 and FHIR, patient identity, consent, imaging with DICOM and DICOMweb, de-identified analytics, audited and break-glass access, CDS, and medical AI governance.
- [Media and streaming](./media-and-streaming.md): reference architecture for streaming: transcoding ladders, HLS/DASH/CMAF, origin and CDN, live vs VOD latency, DRM, storage tiers, egress cost, and WebRTC.
- [IoT and industrial](./iot-and-industrial.md): device identity and provisioning, MQTT, OPC UA, edge store-and-forward, time series, digital twins, predictive maintenance, and OT/IT separation with the Purdue model and IEC 62443.
- [Logistics and supply chain](./logistics-and-supply-chain.md): WMS, TMS, and OMS boundaries, carrier integration, shipment event models, real-time location and geospatial indexing, route optimization, inventory and ATP, demand forecasts, and analytics.
- [Enterprise applications](./enterprise-applications.md): reference architecture for the back office: ERP, CRM, HRMS, documents, search, workflow, integration, identity, sync, SaaS, and enterprise assistants, worked through AtlasMart.
- [Other industries](./other-industries.md): reference sketches for telecom, education, gaming, social media, travel, insurance, government, smart cities, energy, geospatial, research computing, and security platforms.
