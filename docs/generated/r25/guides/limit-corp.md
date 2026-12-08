# Corporate Limit (LIMIT,CORP)

> Illustrative: this screen is modelled on standard T24 behaviour and is not taken from the bank's own walkthrough.

Corporate credit limits, entered in a conventional company. The id is typed T24 style as <customer>.<limit reference>.<serial>, e.g. 100100.0010000.01; only limit reference 0010000 (Term Lending) exists. Total Committed is the commitment of the LIVE loan arrangements on the limit and Available Amount the internal amount less that. A limit can be amended but not reversed, never below its committed amount, and its currency cannot change while loans are committed on it.

## Where to find it

- Menu: Conventional ▸ Customer ▸ Customer Position (View from Customer Position)
- Menu: Conventional ▸ Lending ▸ Limit
- Menu: Conventional ▸ Lending ▸ Authorise/Delete Limit (View from Unauthorised Limit)
- Menu: Conventional ▸ Lending ▸ Limit List (View from Limits)
- Menu: Islamic ▸ Customer ▸ Customer Position (View from Customer Position)
- Command: `LIMIT,CORP I`
- ID format: entered by the user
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

### Limit

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Customer | LIABILITY.NUMBER | display | No | CUSTOMER |  |  |
| Limit Currency | LIMIT.CURRENCY | lookup | Yes | CURRENCY |  |  |
| Approval Date | APPROVAL.DATE | date | Yes |  |  |  |
| Offered Until | OFFERED.UNTIL | date | No |  |  |  |
| Expiry Date | EXPIRY.DATE | date | Yes |  |  |  |
| Internal Amount | INTERNAL.AMOUNT | amount | Yes |  |  |  |
| Advised Amount | ADVISED.AMOUNT | amount | Yes |  |  |  |
| Fixed/Variable | FIXED.VARIABLE | radio | No |  | F |  |
| Notes | NOTES | text | No |  |  | 35 |
| Total Committed | TOTAL.COMMITTED | display | No |  |  |  |
| Available Amount | AVAIL.AMT | display | No |  |  |  |

## Validation rules

| Field | Message | Rule |
| --- | --- | --- |
| Limit Currency | CURRENCY CANNOT CHANGE ON A UTILISED LIMIT | The currency of a LIVE limit cannot change while loans are committed on it |
| Approval Date | APPROVAL DATE CANNOT BE IN THE FUTURE | Date cannot be in the future |
| Offered Until | OFFERED UNTIL CANNOT BE AFTER EXPIRY DATE | Offered Until (OFFERED.UNTIL) must not be after Expiry Date (EXPIRY.DATE) |
| Expiry Date | EXPIRY DATE MUST BE AFTER APPROVAL DATE | Expiry Date (EXPIRY.DATE) must be after Approval Date (APPROVAL.DATE) |
| Internal Amount | INTERNAL AMOUNT MUST BE GREATER THAN ZERO | Must be greater than zero |
| Internal Amount | INTERNAL AMOUNT BELOW COMMITTED AMOUNT | The internal amount cannot be below the total committed on the limit |
| Advised Amount | ADVISED AMOUNT CANNOT EXCEED INTERNAL AMOUNT | Advised Amount (ADVISED.AMOUNT) must not exceed Internal Amount (INTERNAL.AMOUNT) |
| Record | INVALID LIMIT ID | The id is <customer>.0010000.<serial 2 digits> for a live customer |

## Lifecycle

A new record is saved as INAU (waiting for authorisation) when it is committed, or as IHLD when it is put on hold. It becomes LIVE when a different user authorises it.
