# Murabaha Asset Request (IS.ASSET.REQUEST,MURABAHA)

> Illustrative: this screen is modelled on standard T24 behaviour and is not taken from the bank's own walkthrough.

First step of a Murabaha: the customer asks the bank to buy an asset and promises to buy it from the bank once the bank owns it. Entered in the Islamic company only. The asset value is the quantity times the unit price, rounded to the currency decimals. The customer must be Sharia compliant, the asset type permissible, the supplier not the customer itself, the promise to purchase signed, the Sharia approval reference given, and the value, currency and tenor within the product. The request is amended freely until a purchase refers to it and can never be reversed.

## Where to find it

- Menu: Islamic ▸ Murabaha ▸ Asset Request
- Menu: Islamic ▸ Murabaha ▸ Authorise/Delete Asset Request (View from Unauthorised Asset Request)
- Menu: Islamic ▸ Murabaha ▸ Murabaha Pipeline (View from Murabaha Pipeline)
- Command: `IS.ASSET.REQUEST,MURABAHA I`
- ID format: AR/{YYDDD}/{SEQ5}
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

### Request

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Customer | CUSTOMER | lookup | Yes | CUSTOMER |  |  |
| Product | PRODUCT | lookup | Yes | MURABAHA.PRODUCT |  |  |
| Short Title | SHORT.TITLE | text | No |  |  | 35 |
| Requested Tenor | REQUESTED.TENOR | number | Yes |  |  |  |
| Promise Signed | PROMISE.SIGNED | radio | Yes |  | N |  |
| Sharia Approval Ref | SHARIA.APPROVAL.REF | text | Yes |  |  | 20 |
| Stage | STAGE | display | No |  |  |  |
| Purchase Ref | PURCHASE.REF | display | No |  |  |  |

### Asset

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Asset Type | ASSET.TYPE | lookup | Yes | ASSET.TYPE |  |  |
| Asset Description | ASSET.DESCRIPTION | text | No |  |  | 65 |
| Quantity | QUANTITY | number | Yes |  |  |  |
| Unit Price | UNIT.PRICE | amount | Yes |  |  |  |
| Currency | CURRENCY | lookup | Yes | CURRENCY |  |  |
| Asset Value | ASSET.VALUE | display | No |  |  |  |
| Supplier | SUPPLIER | lookup | Yes | VENDOR |  |  |

## Validation rules

| Field | Message | Rule |
| --- | --- | --- |
| Customer | CUSTOMER NOT SHARIA COMPLIANT | Customer (CUSTOMER): the customer must be Sharia compliant |
| Requested Tenor | REQUESTED TENOR MUST BE GREATER THAN ZERO | Requested Tenor (REQUESTED.TENOR) must be greater than zero |
| Requested Tenor | TENOR EXCEEDS PRODUCT MAXIMUM | Requested Tenor (REQUESTED.TENOR) (months) must not exceed the product's maximum tenor |
| Promise Signed | PROMISE TO PURCHASE NOT SIGNED | Promise Signed (PROMISE.SIGNED) must be Y: the customer's promise to purchase is signed |
| Asset Type | ASSET TYPE NOT SHARIA PERMISSIBLE | Asset Type (ASSET.TYPE): the asset type must be marked Sharia permissible |
| Quantity | QUANTITY MUST BE GREATER THAN ZERO | Quantity (QUANTITY) must be greater than zero |
| Unit Price | UNIT PRICE MUST BE GREATER THAN ZERO | Unit Price (UNIT.PRICE) must be greater than zero |
| Unit Price | ASSET VALUE BELOW MINIMUM FOR PRODUCT | Asset Value (ASSET.VALUE) must be at least the product's minimum amount |
| Currency | CURRENCY NOT ALLOWED FOR PRODUCT | Currency (CURRENCY) must be one of the product's currencies |
| Supplier | SUPPLIER CANNOT BE THE CUSTOMER | Supplier (SUPPLIER): the supplier cannot be a vendor whose customer number is the request's Customer (CUSTOMER) |

## Lifecycle

A new record is saved as INAU (waiting for authorisation) when it is committed, or as IHLD when it is put on hold. It becomes LIVE when a different user authorises it.
