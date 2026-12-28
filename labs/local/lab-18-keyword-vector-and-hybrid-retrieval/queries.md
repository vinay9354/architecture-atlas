# Labelled queries for Lab 18

Twenty questions an AtlasMart support agent might type, each labelled with the snippet ids in
`corpus.md` that answer it. Each label was written by hand together with its question, before that
question was run.

Query types:

- `exact`: the question hinges on an exact code or carrier name.
- `paraphrase`: different wording, sharing word stems or forms with the snippet (refunded, refund).
- `typo`: misspelled words, as typed in a hurry.
- `synonym`: different words with the same meaning and almost no shared spelling.

| id | type | query | relevant |
|---|---|---|---|
| q01 | exact | customer order shows TRK-4014 on the parcel delivery | s07 |
| q02 | exact | customer card declined with PAY-3DS-05 at checkout | s09 |
| q03 | exact | order return refused with RTN-E71 | s11 |
| q04 | exact | ADDR-221 on the order | s30 |
| q05 | exact | Swiftmoor Parcel locker | s04 s28 |
| q06 | exact | carrier for an OX number | s05 |
| q07 | exact | GC-0050 refund to card | s12 |
| q08 | paraphrase | how long refunds take to appear for customers | s13 |
| q09 | paraphrase | cancelling orders after packing | s16 |
| q10 | paraphrase | redirecting parcels after handover | s15 |
| q11 | paraphrase | point deductions for returned purchases | s20 |
| q12 | typo | kestral freigt missed delivery slott | s01 |
| q13 | typo | lumen pst letterbox parcle not found | s02 s18 |
| q14 | typo | promo cdoe alredy redeemed | s21 |
| q15 | typo | electronics waranty after retrun window | s23 |
| q16 | typo | refnd timline for retruned item | s13 |
| q17 | synonym | compensating customers for delayed deliveries | s24 |
| q18 | synonym | it came smashed to pieces | s14 |
| q19 | synonym | reimburse a present voucher | s12 |
| q20 | synonym | shopper cannot log in, too many wrong attempts | s25 |
