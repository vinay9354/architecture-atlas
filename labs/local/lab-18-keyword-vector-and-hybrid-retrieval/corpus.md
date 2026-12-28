# AtlasMart support snippets for Lab 18

Thirty short, fictional snippets in the style of AtlasMart's support knowledge base. Carrier names,
error codes, and product codes are invented for this lab. Each snippet is a level-2 heading of the
form `sNN · title` followed by one paragraph; `lab18_data.py` parses this file.

## s01 · Kestrel Freight service terms

Kestrel Freight delivers large items such as furniture and appliances with a two-person crew. The
delivery slot is booked by phone the day before. If the customer misses the slot, Kestrel Freight
charges a redelivery fee, which AtlasMart absorbs once per order.

## s02 · Lumen Post service terms

Lumen Post carries small parcels under 2 kg to the letterbox and does not take a signature. A parcel
shown as delivered to the letterbox but not found by the customer is handled as a missing-parcel
claim after 48 hours.

## s03 · Harbourline Couriers service terms

Harbourline Couriers offers same-day delivery in selected cities for orders placed before 11:00.
Same-day parcels that miss the window move to next-day delivery and the delivery fee is refunded
automatically.

## s04 · Swiftmoor Parcel service terms

Swiftmoor Parcel delivers to parcel lockers. A parcel stays in the locker for 72 hours and then goes
back to the depot and on to the AtlasMart warehouse. The locker opening code is sent to the customer
by text message.

## s05 · Orbix Express service terms

Orbix Express handles cross-border shipments between EU countries, so no customs paperwork is needed.
Orbix Express tracking numbers start with OX followed by ten digits.

## s06 · Tracking error TRK-4041

The Tracking API returns TRK-4041 when the carrier does not recognise the tracking number. Usually
the label was printed but the carrier has not scanned the parcel yet. Ask the customer to wait 24
hours before escalating.

## s07 · Tracking error TRK-4014

TRK-4014 means the tracking data is stale: the carrier has sent no scan for more than five days.
Open a carrier investigation from the case screen in the order management system.

## s08 · Payment error PAY-3DS-02

Checkout shows PAY-3DS-02 when the bank's strong customer authentication step timed out. The order
was not placed and the card was not charged, so the customer can simply try checkout again.

## s09 · Payment error PAY-3DS-05

PAY-3DS-05 means the card issuer declined the authentication. AtlasMart cannot override the issuer;
the customer must contact their bank or choose another payment method.

## s10 · Returns error RTN-E17

The returns portal shows RTN-E17 when the return window has closed. Only a supervisor can approve a
goodwill exception for a late return.

## s11 · Returns error RTN-E71

RTN-E71 appears when an item is marked non-returnable, for example opened hygiene products or
personalised goods. Faulty items are still covered by the warranty process.

## s12 · Digital gift card GC-0050

Product GC-0050 is the digital gift card. Its value cannot be paid back to a bank card; if a gift card
order is cancelled, the balance is reissued as a new gift card.

## s13 · Refund timelines

After the warehouse inspects a returned item, the refund is issued to the original payment method
within 3 working days. The customer's bank may need up to 5 more working days before the money shows
on the statement.

## s14 · Damaged items

If an item arrives broken or damaged, ask the customer for a photo of the item and of the packaging.
Send a replacement straight away without waiting for the damaged item to come back.

## s15 · Changing the delivery address

The delivery address can be edited in the order management system until the parcel is handed to the
carrier. After hand-over only the carrier can redirect the parcel, and not every carrier offers
redirection.

## s16 · Order cancellation

An order can be cancelled free of charge while its status is Pending or Reserved. Once the order is
Packed, cancellation is no longer possible; the customer can refuse the delivery or return the items.

## s17 · Split shipments

Orders with items from different warehouses can arrive in several parcels, each with its own tracking
number. The order page lists every parcel separately.

## s18 · Missing parcel claims

When tracking says delivered but the customer has nothing, check the proof of delivery, wait 48 hours,
and then open a missing-parcel claim with the carrier. Reship the order once the carrier accepts the
claim.

## s19 · Click and collect

Store pickup orders are held for 7 days at the chosen store. The customer needs the pickup code from
the confirmation message and a photo ID.

## s20 · Loyalty points

Loyalty points are credited 14 days after delivery, once the return window has passed. Points earned
on an item that is later returned are deducted from the balance.

## s21 · Promotion error PROMO-409

PROMO-409 means the promotional code was already redeemed on this account. Every code is single-use
per customer account.

## s22 · Price adjustment

If the price of an item drops within 7 days of purchase, the customer can ask for the difference as
store credit.

## s23 · Warranty for electronics

Electronics carry a 2-year manufacturer warranty. Faults that appear after the 30-day return window
are handled as warranty repairs, not as returns.

## s24 · Late delivery compensation

When a parcel arrives more than 3 days after the promised date, agents may offer a refund of the
delivery fee. Larger goodwill credits need a supervisor's approval.

## s25 · Locked customer accounts

An account locks after repeated failed sign-ins. Agents never reset credentials themselves; send the
customer the self-service reset link from the help centre.

## s26 · Wrong item received

If the customer received a different product from the one ordered, book a free collection and
dispatch the correct item. No photo is needed.

## s27 · Large-item returns

Furniture and appliances are returned through a collection booked with Kestrel Freight, not by
drop-off at a counter or locker.

## s28 · Return labels

A return label can be printed or shown as a QR code at a Lumen Post counter or a Swiftmoor Parcel
locker.

## s29 · Faulty item within 30 days

A faulty item reported within 30 days of delivery can be refunded or replaced, whichever the customer
prefers.

## s30 · Address validation error ADDR-221

The order management system shows ADDR-221 when the postcode does not match the town. Correct the
address with the customer before the order can be released to the warehouse.
