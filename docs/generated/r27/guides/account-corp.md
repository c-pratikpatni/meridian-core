# Corporate Account (ACCOUNT,CORP)

> Illustrative: this screen is modelled on standard T24 behaviour and is not taken from the bank's own walkthrough.

Corporate current accounts. The id is 10 digits ending in a mod-11 check digit. An account belongs to the company it was entered in (CO.CODE). The titles default from the customer.

## Where to find it

- Menu: Conventional ▸ Customer ▸ Customer Position (View from Customer Position)
- Menu: Conventional ▸ Accounts ▸ Corporate Account
- Menu: Conventional ▸ Accounts ▸ Authorise/Delete Account (View from Unauthorised Account)
- Menu: Conventional ▸ Accounts ▸ Account List (View from Accounts)
- Menu: Islamic ▸ Customer ▸ Customer Position (View from Customer Position)
- Command: `ACCOUNT,CORP I`
- ID format: ACCOUNT
- Companies: All companies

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

### Account

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Customer | CUSTOMER | lookup | Yes | CUSTOMER |  |  |
| Category | CATEGORY | lookup | Yes | CATEGORY | 1001 |  |
| Currency | CURRENCY | lookup | Yes | CURRENCY |  |  |
| Account Title 1 | ACCOUNT.TITLE.1 | text | Yes |  |  | 35 |
| Short Title | SHORT.TITLE | text | Yes |  |  | 35 |
| Mnemonic | MNEMONIC | text | No |  |  | 10 |

## Validation rules

| Field | Message | Rule |
| --- | --- | --- |
| Mnemonic | MNEMONIC ALREADY EXISTS | Must be unique across the application (case-insensitive) |

## Lifecycle

A new record is saved as INAU (waiting for authorisation) when it is committed, or as IHLD when it is put on hold. It becomes LIVE when a different user authorises it. A live record is reversed with the R function; the reversal is RNAU until it is authorised.
