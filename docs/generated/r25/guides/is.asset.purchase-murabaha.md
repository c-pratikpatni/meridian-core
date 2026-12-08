# Murabaha Asset Purchase (IS.ASSET.PURCHASE,MURABAHA)

> Illustrative: this screen is modelled on standard T24 behaviour and is not taken from the bank's own walkthrough.

Second step of a Murabaha: the bank buys the asset the customer asked for. The purchase is made against an authorised asset request that no other purchase holds; the supplier, quantity and unit price come from the request and the cost price is the quantity times the unit price plus the additional costs. The purchase date cannot be in the future, the possession date cannot be before it, and the down payment the customer makes must be less than the cost price. Authorising the purchase moves the request to PURCHASED. A purchase can be amended until a sale refers to it, which is how possession of the asset is confirmed later, and can never be reversed.

## Where to find it

- Menu: Islamic ▸ Murabaha ▸ Asset Purchase
- Menu: Islamic ▸ Murabaha ▸ Authorise/Delete Asset Purchase (View from Unauthorised Asset Purchase)
- Command: `IS.ASSET.PURCHASE,MURABAHA I`
- ID format: AP/{YYDDD}/{SEQ5}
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

### Purchase

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Asset Request | ASSET.REQUEST | lookup | Yes | IS.ASSET.REQUEST |  |  |
| Customer | CUSTOMER | display | No |  |  |  |
| Currency | CURRENCY | display | No |  |  |  |
| Asset Type | ASSET.TYPE | display | No |  |  |  |
| Supplier | SUPPLIER | lookup | Yes | VENDOR |  |  |
| Quantity | QUANTITY | number | Yes |  |  |  |
| Unit Price | UNIT.PRICE | amount | Yes |  |  |  |
| Approved Quotation | APPROVED.QUOTATION | text | No |  |  | 35 |
| Additional Costs | ADDITIONAL.COSTS | amount | No |  | 0 |  |
| Down Payment | DOWN.PAYMENT | amount | No |  | 0 |  |
| Cost Price | COST.PRICE | display | No |  |  |  |
| Vendor Account | VENDOR.ACCOUNT | text | No |  |  | 35 |
| Stage | STAGE | display | No |  |  |  |
| Sale Ref | SALE.REF | display | No |  |  |  |

### Possession

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Purchase Date | PURCHASE.DATE | date | Yes |  |  |  |
| Possession Date | POSSESSION.DATE | date | No |  |  |  |
| Possession Confirmed | POSSESSION.CONFIRMED | radio | Yes |  | N |  |

## Validation rules

| Field | Message | Rule |
| --- | --- | --- |
| Asset Request | ASSET REQUEST NOT AUTHORISED | Asset Request (ASSET.REQUEST) must be an authorised asset request: not only unauthorised, and with no unauthorised amendment pending; an unknown id is refused as missing |
| Asset Request | ASSET REQUEST ALREADY PURCHASED | Asset Request (ASSET.REQUEST) must not be held by another purchase, authorised or not |
| Asset Request | ASSET REQUEST CANNOT BE CHANGED | Asset Request (ASSET.REQUEST) cannot be changed once the purchase is authorised: the request it bought is already marked as purchased |
| Supplier | SUPPLIER CANNOT BE THE CUSTOMER | Supplier (SUPPLIER): the supplier cannot be a vendor whose customer number is the request's Customer (CUSTOMER) |
| Quantity | QUANTITY MUST BE GREATER THAN ZERO | Quantity (QUANTITY) must be greater than zero |
| Unit Price | UNIT PRICE MUST BE GREATER THAN ZERO | Unit Price (UNIT.PRICE) must be greater than zero |
| Down Payment | DOWN PAYMENT MUST BE LESS THAN COST PRICE | Down Payment (DOWN.PAYMENT) must be less than Cost Price (COST.PRICE) |
| Purchase Date | PURCHASE DATE CANNOT BE IN THE FUTURE | Date cannot be in the future |
| Possession Date | POSSESSION DATE BEFORE PURCHASE DATE | Possession Date (POSSESSION.DATE) cannot be before Purchase Date (PURCHASE.DATE) |
| Possession Date | POSSESSION DATE CANNOT BE IN THE FUTURE | Possession Date (POSSESSION.DATE) cannot be in the future once Possession Confirmed (POSSESSION.CONFIRMED) is Y |

## Lifecycle

A new record is saved as INAU (waiting for authorisation) when it is committed, or as IHLD when it is put on hold. It becomes LIVE when a different user authorises it.
