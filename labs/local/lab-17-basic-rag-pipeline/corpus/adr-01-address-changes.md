---
id: ADR-01
title: Changing a delivery address
access: all-support
updated: 2026-09-30
---

An agent can change the delivery address of an order until the shipping label is created. After that moment the address is printed on the parcel and the change must go through the carrier.

Once the label exists, request a carrier redirect from the order page. Not every carrier supports redirects; the carrier list in the Order Management System shows which ones do. If the carrier does not support a redirect, offer to cancel delivery and return the parcel to the warehouse, then place a new order to the correct address.

For security, only change an address after verifying the customer through the standard identity checks, and never to an address supplied in a chat message from another account.
