# Loan Arrangement Overview (AA.ARRANGEMENT)

> Illustrative: this screen is modelled on standard T24 behaviour and is not taken from the bank's own walkthrough.

Corporate loan arrangements. See-only: an arrangement is created when its new-loan activity is authorised (status AUTH) and updated by its disbursement activities (status CURRENT after the first). Undrawn is the commitment less the total disbursed.

## Where to find it

- Menu: Conventional ▸ Customer ▸ Customer Position (View from Customer Position)
- Menu: Conventional ▸ Lending ▸ Loans by Customer (View from Loans)
- Menu: Islamic ▸ Customer ▸ Customer Position (View from Customer Position)
- Command: `ENQ CUSTOMER.POSITION`
- Command: `ENQ LOAN.LIST`
- ID format: AA{YYDDD}{X5}
- Companies: All companies

## Functions

| Function | Inputter | Authoriser | Senior |
| --- | --- | --- | --- |
| S See | Yes | Yes | Yes |
| V Verify | Yes | No | No |
| E Unauthorised list | Yes | Yes | Yes |
| L Live list | Yes | Yes | Yes |

## Fields

### Arrangement

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Customer | CUSTOMER | display | No | CUSTOMER |  |  |
| Product | PRODUCT | display | No | LENDING.PRODUCT |  |  |
| Currency | CURRENCY | display | No | CURRENCY |  |  |
| Commitment Amount | COMMITMENT.AMOUNT | display | No |  |  |  |
| Total Disbursed | TOTAL.DISBURSED | display | No |  |  |  |
| Undrawn | UNDRAWN | display | No |  |  |  |
| Effective Date | EFFECTIVE.DATE | display | No |  |  |  |
| Term | TERM | display | No |  |  |  |
| Maturity Date | MATURITY.DATE | display | No |  |  |  |
| Fixed Rate | FIXED.RATE | display | No |  |  |  |
| Day Basis | DAY.BASIS | display | No |  |  |  |
| Payment Type | PAYMENT.TYPE | display | No |  |  |  |
| Payment Frequency | PAYMENT.FREQ | display | No |  |  |  |
| First Payment Date | FIRST.PAYMENT.DATE | display | No |  |  |  |
| Limit Reference | LIMIT.REFERENCE | display | No | LIMIT |  |  |
| Payout Account | PAYOUT.ACCOUNT | display | No | ACCOUNT |  |  |
| Payin Account | PAYIN.ACCOUNT | display | No | ACCOUNT |  |  |
| Arr Status | ARR.STATUS | display | No |  |  |  |
| Orig Activity | ORIG.ACTIVITY | display | No |  |  |  |

## Lifecycle

This screen is see-only: records are viewed and listed (S, V, E, L) but cannot be entered, authorised or changed here.
