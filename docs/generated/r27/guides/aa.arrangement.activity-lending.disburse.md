# Disburse Corporate Loan (AA.ARRANGEMENT.ACTIVITY,LENDING.DISBURSE)

> Illustrative: this screen is modelled on standard T24 behaviour and is not taken from the bank's own walkthrough.

Drawdown of a LIVE corporate loan arrangement (activity LENDING-DISBURSE-COMMITMENT), entered in a conventional company. Customer, currency, commitment and undrawn amount come from the arrangement, and the payout account defaults to the arrangement's (it must be the customer's account in the arrangement currency). Undrawn is the commitment less the total disbursed and less the other unauthorised drawdowns on the arrangement, so two pending drawdowns cannot overdraw it. Partial drawdowns are allowed. Authorising the activity updates the arrangement: total disbursed, undrawn and status CURRENT.

## Where to find it

- Menu: Conventional ▸ Lending ▸ Disburse Loan
- Menu: Conventional ▸ Lending ▸ Authorise/Delete Loan Activity (View from Unauthorised Loan Activity)
- Command: `AA.ARRANGEMENT.ACTIVITY,LENDING.DISBURSE I`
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
| Arrangement | ARRANGEMENT | lookup | Yes | AA.ARRANGEMENT |  |  |
| Customer | CUSTOMER | display | No | CUSTOMER |  |  |
| Currency | CURRENCY | display | No | CURRENCY |  |  |
| Commitment Amount | COMMITMENT.AMOUNT | display | No |  |  |  |
| Undrawn | UNDRAWN | display | No |  |  |  |

### Disbursement

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Effective Date | EFFECTIVE.DATE | date | Yes |  |  |  |
| Amount | AMOUNT | amount | Yes |  |  |  |
| Payout Account | PAYOUT.ACCOUNT | lookup | Yes | ACCOUNT |  |  |

## Validation rules

| Field | Message | Rule |
| --- | --- | --- |
| Effective Date | EFFECTIVE DATE CANNOT BE IN THE PAST | Date cannot be before today |
| Effective Date | DISBURSEMENT DATE BEFORE ARRANGEMENT START | The drawdown cannot be before the arrangement's effective date |
| Effective Date | DISBURSEMENT DATE NOT BEFORE MATURITY DATE | The drawdown must be before the arrangement's maturity date |
| Amount | AMOUNT MUST BE GREATER THAN ZERO | The amount must be greater than zero |
| Amount | AMOUNT EXCEEDS UNDRAWN COMMITMENT | The amount cannot exceed the commitment less the total disbursed and the other unauthorised drawdowns |
| Payout Account | PAYOUT ACCOUNT ACCOUNT NOT FOR CUSTOMER IN <currency> | The payout account must be the arrangement customer's, in the arrangement currency |

## Lifecycle

A new record is saved as INAU (waiting for authorisation) when it is committed, or as IHLD when it is put on hold. It becomes LIVE when a different user authorises it.
