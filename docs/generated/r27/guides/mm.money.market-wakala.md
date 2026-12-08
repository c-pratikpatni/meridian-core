# Wakala Deposit (MM.MONEY.MARKET,WAKALA)

Customer Wakala (agency) deposits, entered in the Islamic company only. The product gives the category, minimum amount, maximum tenor, currencies and permitted profit-rate band. Maturity accepts a tenor (3M, 90D) from the start date. The settlement accounts default to the customer's live account in the deal currency. Every deal carries the override EXPECTED PROFIT RATE IS NOT GUARANTEED; a rate outside the product band, or a principal above 5,000,000, needs a senior authoriser.

## Where to find it

- Menu: Conventional ▸ Customer ▸ Customer Position (View from Customer Position)
- Menu: Islamic ▸ Treasury ▸ Wakala Deposit
- Menu: Islamic ▸ Treasury ▸ Authorise/Delete Wakala (View from Unauthorised Wakala Deposit)
- Menu: Islamic ▸ Treasury ▸ Wakala Deposits by Customer (View from Wakala Deposits)
- Menu: Islamic ▸ Customer ▸ Customer Position (View from Customer Position)
- Command: `MM.MONEY.MARKET,WAKALA I`
- ID format: MM/{YYDDD}/{SEQ5}
- Companies: ISLAMIC HEAD OFFICE

## Functions

| Function | Inputter | Authoriser | Senior |
| --- | --- | --- | --- |
| I Input | Yes | No | No |
| A Authorise | No | Yes | Yes |
| S See | Yes | Yes | Yes |
| D Delete | Yes | Yes | Yes |
| R Reverse | No | Yes | Yes |
| V Verify | Yes | No | No |
| H Hold | Yes | No | No |
| E Unauthorised list | Yes | Yes | Yes |
| L Live list | Yes | Yes | Yes |

## Fields

### Deal

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Customer | CUSTOMER.ID | lookup | Yes | CUSTOMER |  |  |
| Deal Date | DEAL.DATE | display | No |  |  |  |
| Category | CATEGORY | display | No | CATEGORY |  |  |
| Product Type | PRODUCT.TYPE | lookup | Yes | WAKALA.PRODUCT |  |  |
| Currency | CURRENCY | lookup | Yes | CURRENCY |  |  |
| Principal | PRINCIPAL | amount | Yes |  |  |  |
| Start Date | VALUE.DATE | date | No |  |  |  |
| Maturity Date | MATURITY.DATE | date | Yes |  |  |  |
| Profit Rate type | INT.RATE.TYPE | radio | No |  | 1 |  |
| Profit Basis | INTEREST.BASIS | select | No |  |  |  |
| Profit Rate (Fixed) | INTEREST.RATE | number | No |  |  |  |
| Profit Key | INTEREST.KEY | text | No |  |  | 20 |
| Total Profit Amt | TOTAL.INTEREST.AMT | display | No |  |  |  |
| Profit Start Dt | INT.PERIOD.START | display | No |  |  |  |
| Profit End Dt | INT.PERIOD.END | display | No |  |  |  |
| Pledge Status | PLEDGE.STATUS | radio | No |  |  |  |
| Diary / Our Remarks | OUR.REMARKS | text | No |  |  | 35 |
| Charge Code | CHARGE.CODE | text | No |  |  | 20 |
| Charge Amount | CHARGE.AMOUNT | amount | No |  |  |  |
| Chrg Liq Acct | CHRG.LIQ.ACCT | lookup | No | ACCOUNT |  |  |
| Chg Tax Code | CHG.TAX.CODE | display | No |  |  |  |
| Chg Tax Amt | CHG.TAX.AMT | display | No |  |  |  |
| Chg Tax Amt Lcy | CHG.TAX.AMT.LCY | display | No |  |  |  |
| Total Tax On Chg | TOTAL.TAX.ON.CHG | display | No |  |  |  |

### Settlement

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Drawdown Account | DRAWDOWN.ACCOUNT | lookup | No | ACCOUNT |  |  |
| Principal Liq Acct | PRIN.LIQ.ACCT | lookup | No | ACCOUNT |  |  |
| Profit Liq Acct | INT.LIQ.ACCT | lookup | No | ACCOUNT |  |  |

## Validation rules

| Field | Message | Rule |
| --- | --- | --- |
| Customer | CUSTOMER NOT SHARIA COMPLIANT | The customer must be Sharia compliant |
| Currency | CURRENCY NOT ALLOWED FOR PRODUCT | The currency must be one of the product's currencies |
| Principal | PRINCIPAL BELOW MINIMUM FOR PRODUCT | The principal must be at least the product's minimum amount |
| Start Date | START DATE CANNOT BE IN THE PAST | Date cannot be before today |
| Maturity Date | MATURITY DATE MUST BE AFTER START DATE | Maturity Date (MATURITY.DATE) must be after Start Date (VALUE.DATE) |
| Maturity Date | TENOR EXCEEDS PRODUCT MAXIMUM | The maturity must be within the product's maximum tenor (months from the start date) |
| Profit Rate (Fixed) | PROFIT RATE (FIXED) INPUT MISSING | Profit Rate (Fixed) (INTEREST.RATE) is mandatory for profit rate type 1 |
| Profit Rate (Fixed) | PROFIT RATE (FIXED) INPUT NOT ALLOWED | Profit Rate (Fixed) (INTEREST.RATE) must be blank for profit rate type 9 |
| Profit Rate (Fixed) | ONLY ONE OF RATE OR KEY ALLOWED | Only one of Profit Rate (Fixed) and Profit Key may be entered |
| Profit Key | PROFIT KEY INPUT MISSING | Profit Key (INTEREST.KEY) is mandatory for profit rate type 3 |
| Profit Key | PROFIT KEY INPUT NOT ALLOWED | Profit Key (INTEREST.KEY) must be blank for profit rate type 9 |
| Record | NO SETTLEMENT ACCOUNT FOR CUSTOMER IN <CCY> | The customer needs a live account in the deal currency |

## Overrides

| Field | Message | Senior authoriser |
| --- | --- | --- |
| Principal | DEPOSIT EXCEEDS 5,000,000 — TREASURY APPROVAL | Yes |
| Maturity Date | MATURITY DATE FALLS ON A HOLIDAY | No |
| Profit Rate (Fixed) | PROFIT RATE OUTSIDE PERMITTED RANGE | Yes |
| Record | EXPECTED PROFIT RATE IS NOT GUARANTEED | No |

## Lifecycle

A new record is saved as INAU (waiting for authorisation) when it is committed, or as IHLD when it is put on hold. It becomes LIVE when a different user authorises it. An override marked for a senior authoriser needs a SENIOR user to authorise the record. A live record is reversed with the R function; the reversal is RNAU until it is authorised.
