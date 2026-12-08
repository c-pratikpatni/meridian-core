# Murabaha Finance Overview (ISLAMIC.FINANCE)

> Illustrative: this screen is modelled on standard T24 behaviour and is not taken from the bank's own walkthrough.

Murabaha finances. See-only: a finance is created, with status CURRENT, when its Murabaha sale is authorised, under the finance reference the sale was given on commit. It carries the request, purchase and sale it came from and the terms of the sale; the repayment schedule is worked out from these terms. Finance references come from the same sequence as loan arrangements, so a finance and a loan never share a reference.

## Where to find it

- Menu: Conventional ▸ Customer ▸ Customer Position (View from Customer Position)
- Menu: Islamic ▸ Customer ▸ Customer Position (View from Customer Position)
- Menu: Islamic ▸ Murabaha ▸ Murabaha Finances (View from Murabaha Finances)
- Command: `ENQ CUSTOMER.POSITION`
- Command: `ENQ MURABAHA.LIST`
- ID format: AA{YYDDD}{X5}
- Companies: ISLAMIC HEAD OFFICE

## Functions

| Function | Inputter | Authoriser | Senior |
| --- | --- | --- | --- |
| S See | Yes | Yes | Yes |
| V Verify | Yes | No | No |
| E Unauthorised list | Yes | Yes | Yes |
| L Live list | Yes | Yes | Yes |

## Fields

### Finance

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Customer | CUSTOMER | display | No | CUSTOMER |  |  |
| Product | PRODUCT | display | No | MURABAHA.PRODUCT |  |  |
| Currency | CURRENCY | display | No | CURRENCY |  |  |
| Asset Request | ASSET.REQUEST | display | No | IS.ASSET.REQUEST |  |  |
| Asset Purchase | ASSET.PURCHASE | display | No | IS.ASSET.PURCHASE |  |  |
| Murabaha Sale | ORIG.SALE | display | No | IS.MURABAHA.SALE |  |  |
| Asset Type | ASSET.TYPE | display | No | ASSET.TYPE |  |  |
| Fin Status | FIN.STATUS | display | No |  |  |  |

### Terms

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Cost Price | COST.PRICE | display | No |  |  |  |
| Down Payment | DOWN.PAYMENT | display | No |  |  |  |
| Financed Amount | FINANCED.AMOUNT | display | No |  |  |  |
| Profit Method | PROFIT.METHOD | display | No |  |  |  |
| Profit Rate | PROFIT.RATE | display | No |  |  |  |
| Profit Amount | PROFIT.AMOUNT | display | No |  |  |  |
| Sale Price | SALE.PRICE | display | No |  |  |  |
| Sale Date | SALE.DATE | display | No |  |  |  |
| Tenor | TENOR | display | No |  |  |  |
| Repayment Freq | REPAYMENT.FREQ | display | No |  |  |  |
| First Repay Date | FIRST.REPAY.DATE | display | No |  |  |  |
| No Of Instalments | NO.OF.INSTALMENTS | display | No |  |  |  |
| Instalment Amount | INSTALMENT.AMOUNT | display | No |  |  |  |
| Maturity Date | MATURITY.DATE | display | No |  |  |  |
| Settlement Account | SETTLEMENT.ACCOUNT | display | No | ACCOUNT |  |  |

## Lifecycle

This screen is see-only: records are viewed and listed (S, V, E, L) but cannot be entered, authorised or changed here.
