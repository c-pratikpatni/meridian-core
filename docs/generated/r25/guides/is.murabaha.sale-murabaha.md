# Murabaha Sale (IS.MURABAHA.SALE,MURABAHA)

> Illustrative: this screen is modelled on standard T24 behaviour and is not taken from the bank's own walkthrough.

Third step of a Murabaha: the bank sells the asset it has bought to the customer at its cost plus an agreed profit, payable in instalments. The sale is made only on an authorised purchase that no other sale holds and whose asset is confirmed in the bank's possession. The financed amount is the cost price less the down payment; the profit is flat or reducing at the profit rate over the tenor, and the sale price is the financed amount plus the profit. Authorising the sale creates the Murabaha finance under the finance reference allocated on commit, and moves the purchase to SOLD and the request to FINANCED. An authorised sale can never be amended or reversed.

## Where to find it

- Menu: Islamic ▸ Murabaha ▸ Murabaha Sale
- Menu: Islamic ▸ Murabaha ▸ Authorise/Delete Murabaha Sale (View from Unauthorised Murabaha Sale)
- Command: `IS.MURABAHA.SALE,MURABAHA I`
- ID format: MS/{YYDDD}/{SEQ5}
- Companies: ISLAMIC HEAD OFFICE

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

### Sale

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Asset Purchase | ASSET.PURCHASE | lookup | Yes | IS.ASSET.PURCHASE |  |  |
| Customer | CUSTOMER | display | No | CUSTOMER |  |  |
| Currency | CURRENCY | display | No | CURRENCY |  |  |
| Cost Price | COST.PRICE | display | No |  |  |  |
| Down Payment | DOWN.PAYMENT | display | No |  |  |  |
| Possession Date | POSSESSION.DATE | display | No |  |  |  |
| Sale Date | SALE.DATE | date | Yes |  |  |  |
| Financed Amount | FINANCED.AMOUNT | display | No |  |  |  |
| Profit Method | PROFIT.METHOD | select | Yes |  |  |  |
| Profit Rate | PROFIT.RATE | number | Yes |  |  |  |
| Profit Amount | PROFIT.AMOUNT | display | No |  |  |  |
| Sale Price | SALE.PRICE | display | No |  |  |  |
| Finance Ref | FINANCE.REF | display | No |  |  |  |

### Repayment

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Tenor | TENOR | number | Yes |  |  |  |
| Repayment Freq | REPAYMENT.FREQ | select | Yes |  | M |  |
| First Repay Date | FIRST.REPAY.DATE | date | Yes |  |  |  |
| No Of Instalments | NO.OF.INSTALMENTS | display | No |  |  |  |
| Instalment Amount | INSTALMENT.AMOUNT | display | No |  |  |  |
| Maturity Date | MATURITY.DATE | display | No |  |  |  |

### Settlement

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Settlement Account | SETTLEMENT.ACCOUNT | lookup | No | ACCOUNT |  |  |
| Charity Undertaking | CHARITY.UNDERTAKING | radio | Yes |  | N |  |

## Validation rules

| Field | Message | Rule |
| --- | --- | --- |
| Asset Purchase | ASSET NOT IN BANK POSSESSION | Asset Purchase (ASSET.PURCHASE) must be an authorised asset purchase, with no unauthorised amendment pending, whose Possession Confirmed (POSSESSION.CONFIRMED) is Y; an unknown id is refused as missing |
| Asset Purchase | ASSET ALREADY SOLD | Asset Purchase (ASSET.PURCHASE) must not be sold already, nor held by another sale, authorised or not |
| Sale Date | SALE DATE BEFORE POSSESSION DATE | Sale Date (SALE.DATE) cannot be before the purchase's possession date (its purchase date when possession was confirmed without a date) |
| Sale Date | SALE DATE CANNOT BE IN THE PAST | Sale Date (SALE.DATE) cannot be before the business date |
| Profit Rate | PROFIT RATE MUST BE GREATER THAN ZERO | Profit Rate (PROFIT.RATE) must be greater than zero |
| Tenor | TENOR MUST BE GREATER THAN ZERO | Tenor (TENOR) must be greater than zero |
| Tenor | TENOR NOT A MULTIPLE OF REPAYMENT FREQUENCY | Tenor (TENOR) (months) must be a whole number of repayment periods of Repayment Freq (REPAYMENT.FREQ) (1 month for M, 3 for Q) |
| Tenor | TENOR EXCEEDS PRODUCT MAXIMUM | Tenor (TENOR) (months) must not exceed the maximum tenor of the request's product |
| First Repay Date | FIRST REPAYMENT DATE MUST BE AFTER SALE DATE | First Repay Date (FIRST.REPAY.DATE) must be after Sale Date (SALE.DATE) |
| Charity Undertaking | LATE PAYMENT CHARITY UNDERTAKING REQUIRED | Charity Undertaking (CHARITY.UNDERTAKING) must be Y: the customer undertakes to give any late payment charge to charity |
| Record | NO SETTLEMENT ACCOUNT FOR CUSTOMER IN <CCY> | The Customer (CUSTOMER) needs a live account in the Currency (CURRENCY) of the sale |

## Overrides

| Field | Message | Senior authoriser |
| --- | --- | --- |
| Profit Rate | PROFIT RATE OUTSIDE PERMITTED RANGE | Yes |

## Lifecycle

A new record is saved as INAU (waiting for authorisation) when it is committed, or as IHLD when it is put on hold. It becomes LIVE when a different user authorises it. An override marked for a senior authoriser needs a SENIOR user to authorise the record.
