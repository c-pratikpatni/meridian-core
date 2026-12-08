# New Corporate Loan (AA.ARRANGEMENT.ACTIVITY,LENDING.NEW)

> Illustrative: this screen is modelled on standard T24 behaviour and is not taken from the bank's own walkthrough.

New corporate loan (activity LENDING-NEW-ARRANGEMENT), entered in a conventional company. The product gives the currencies, minimum amount, maximum term, rate band and repayment types. Term is a T24 term (36M, 5Y, 180D) from the effective date. The settlement accounts default to the customer's live account in the loan currency, the limit to the customer's only live limit in that currency. The arrangement id is allocated on commit; authorising the activity creates the LIVE AA.ARRANGEMENT. A loan above the available limit or a rate outside the band needs a senior authoriser.

## Where to find it

- Menu: Conventional ▸ Lending ▸ New Loan
- Menu: Conventional ▸ Lending ▸ Authorise/Delete Loan Activity (View from Unauthorised Loan Activity)
- Command: `AA.ARRANGEMENT.ACTIVITY,LENDING.NEW I`
- ID format: AAACT{YYDDD}{SEQ5}
- Companies: HEAD OFFICE, LONDON

## Functions

| Function | Inputter | Authoriser | Senior |
| --- | --- | --- | --- |
| I Input | Yes | No | No |
| A Authorise | No | Yes | Yes |
| S See | Yes | Yes | Yes |
| D Delete | Yes | Yes | Yes |
| V Verify | Yes | No | No |
| H Hold | Yes | No | No |
| E Unauthorised list | Yes | Yes | Yes |
| L Live list | Yes | Yes | Yes |

## Fields

### Arrangement

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Activity | ACTIVITY | display | No |  |  |  |
| Arrangement | ARRANGEMENT | display | No |  |  |  |
| Customer | CUSTOMER | lookup | Yes | CUSTOMER |  |  |
| Product | PRODUCT | lookup | Yes | LENDING.PRODUCT |  |  |
| Currency | CURRENCY | lookup | Yes | CURRENCY |  |  |
| Effective Date | EFFECTIVE.DATE | date | Yes |  |  |  |

### Commitment

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Amount | AMOUNT | amount | Yes |  |  |  |
| Term | TERM | text | Yes |  |  |  |
| Maturity Date | MATURITY.DATE | display | No |  |  |  |

### Principal Interest

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Fixed Rate | FIXED.RATE | number | Yes |  |  |  |
| Day Basis | DAY.BASIS | display | No |  |  |  |

### Payment Schedule

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Payment Type | PAYMENT.TYPE | select | Yes |  |  |  |
| Payment Frequency | PAYMENT.FREQ | select | Yes |  | M |  |
| First Payment Date | FIRST.PAYMENT.DATE | date | Yes |  |  |  |

### Settlement

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Payout Account | PAYOUT.ACCOUNT | lookup | No | ACCOUNT |  |  |
| Payin Account | PAYIN.ACCOUNT | lookup | No | ACCOUNT |  |  |

### Limit

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Limit Reference | LIMIT.REFERENCE | lookup | Yes | LIMIT |  |  |
| Limit Available | LIMIT.AVAIL | display | No |  |  |  |

## Validation rules

| Field | Message | Rule |
| --- | --- | --- |
| Currency | CURRENCY NOT ALLOWED FOR PRODUCT | The currency must be one of the product's currencies |
| Effective Date | EFFECTIVE DATE CANNOT BE IN THE PAST | Date cannot be before today |
| Amount | AMOUNT BELOW MINIMUM FOR PRODUCT | The amount must be at least the product's minimum amount |
| Term | INVALID TERM | A T24 term: nD, nM or nY (e.g. 36M, 5Y, 180D) |
| Term | TERM EXCEEDS PRODUCT MAXIMUM | The maturity must be within the product's maximum term (months from the effective date) |
| Payment Type | PAYMENT TYPE NOT ALLOWED FOR PRODUCT | The payment type must be one of the product's payment types |
| Payment Frequency | PAYMENT FREQUENCY NOT ALLOWED FOR PAYMENT TYPE | A BULLET loan pays its interest monthly or quarterly |
| First Payment Date | FIRST PAYMENT DATE MUST BE AFTER EFFECTIVE DATE | First Payment Date (FIRST.PAYMENT.DATE) must be after Effective Date (EFFECTIVE.DATE) |
| First Payment Date | FIRST PAYMENT DATE AFTER MATURITY DATE | The first payment date cannot be after the maturity date |
| Limit Reference | LIMIT DOES NOT BELONG TO CUSTOMER | The limit must be the customer's |
| Limit Reference | LIMIT CURRENCY DIFFERS FROM LOAN CURRENCY | The limit must be in the loan currency |
| Limit Reference | LIMIT EXPIRED | The limit must not have expired (expiry after the business date) |
| Record | NO SETTLEMENT ACCOUNT FOR CUSTOMER IN <CCY> | The customer needs a live account in the loan currency |

## Overrides

| Field | Message | Senior authoriser |
| --- | --- | --- |
| Term | MATURITY DATE FALLS ON A HOLIDAY | No |
| Fixed Rate | INTEREST RATE OUTSIDE PERMITTED RANGE | Yes |
| Limit Reference | LIMIT <id> EXCEEDED BY <CCY> <amount> | Yes |
| Limit Reference | LOAN MATURITY AFTER LIMIT EXPIRY | No |

## Lifecycle

A new record is saved as INAU (waiting for authorisation) when it is committed, or as IHLD when it is put on hold. It becomes LIVE when a different user authorises it. An override marked for a senior authoriser needs a SENIOR user to authorise the record.
