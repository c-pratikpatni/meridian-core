# Corporate Customer (CUSTOMER,CORP)

Corporate customers (CIF). Customers are shared across companies. Entering SECTOR defaults Industry, Target, Nationality, Residence and Customer Status; a prohibited Industry forces Sharia Compliant to N. Nationality and the mandatory Tax Residence are on the Regulatory tab.

## Where to find it

- Menu: Conventional ▸ Customer ▸ Corporate Customer
- Menu: Conventional ▸ Customer ▸ Authorise/Delete Customer (View from Unauthorised Customer)
- Menu: Conventional ▸ Customer ▸ Find Customer (View from Customers)
- Menu: Conventional ▸ Customer ▸ Customer Position (View from Customer Position)
- Menu: Islamic ▸ Customer ▸ Customer Position (View from Customer Position)
- Command: `CUSTOMER,CORP I`
- ID format: next number from 100300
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

### Customer

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Mnemonic | MNEMONIC | text | Yes |  |  |  |
| Customer Short Name | SHORT.NAME | text | Yes |  |  | 35 |
| GB Name 1 | NAME.1 | text | Yes |  |  | 35 |
| GB Name 2 | NAME.2 | text | No |  |  | 35 |
| GB Street | STREET | text | Yes |  |  | 35 |
| GB Address | ADDRESS | text | No |  |  | 35 |
| GB Town Country | TOWN.COUNTRY | text | No |  |  | 35 |
| GB Post Code | POST.CODE | text | No |  |  | 35 |
| GB Country | COUNTRY | text | No |  |  | 35 |
| Relation Code | RELATION.CODE | lookup | No | RELATION |  |  |
| Rel Customer | REL.CUSTOMER | lookup | No | CUSTOMER |  |  |
| Sector | SECTOR | lookup | Yes | SECTOR |  |  |
| Account Officer | ACCOUNT.OFFICER | lookup | Yes | DEPT.ACCT.OFFICER |  |  |
| Industry | INDUSTRY | lookup | Yes | INDUSTRY |  |  |
| Target | TARGET | lookup | Yes | TARGET |  |  |
| Customer Status | CUSTOMER.STATUS | lookup | Yes | CUSTOMER.STATUS |  |  |
| Residence | RESIDENCE | lookup | Yes | COUNTRY |  |  |
| Legal ID | LEGAL.ID | text | Yes |  |  | 20 |
| Legal Doc Name | LEGAL.DOC.NAME | select | Yes |  |  |  |
| Legal Holder Name | LEGAL.HOLDER.NAME | text | No |  |  | 35 |
| Legal Iss Auth | LEGAL.ISS.AUTH | text | No |  |  | 35 |
| Legal Iss Date | LEGAL.ISS.DATE | date | No |  |  |  |
| Legal Exp Date | LEGAL.EXP.DATE | date | Yes |  |  |  |
| Off Phone | OFF.PHONE | text | No |  |  | 20 |
| Birth Incorp Date | BIRTH.INCORP.DATE | date | Yes |  |  |  |
| Language | LANGUAGE | lookup | Yes | LANGUAGE |  |  |
| Posting Restrict | POSTING.RESTRICT | select | No |  |  |  |
| Sharia Compliant | SHARIA.COMPLIANT | radio | No |  |  |  |
| Islamic Customer | ISLAMIC.CUSTOMER | radio | No |  | N |  |

### Regulatory

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Nationality | NATIONALITY | lookup | Yes | COUNTRY |  |  |
| Tax Residence | TAX.RESIDENCE | lookup | Yes | COUNTRY |  |  |

## Validation rules

| Field | Message | Rule |
| --- | --- | --- |
| Mnemonic | MNEMONIC TOO FEW CHARACTERS | Must be at least 3 characters |
| Mnemonic | MNEMONIC TOO MANY CHARACTERS | Must be at most 10 characters |
| Mnemonic | MNEMONIC FIRST CHARACTER MUST BE ALPHA | First character must be a letter |
| Mnemonic | MNEMONIC ALREADY EXISTS | Must be unique across the application (case-insensitive) |
| Relation Code | RELATION CODE INPUT MISSING / REL CUSTOMER INPUT MISSING | Relation Code (RELATION.CODE) and Rel Customer (REL.CUSTOMER) must both be entered or both left blank |
| Rel Customer | REL CUSTOMER CANNOT RELATE TO ITSELF | Rel Customer (REL.CUSTOMER) cannot be the customer itself |
| Legal Exp Date | LEGAL EXP DATE MUST BE GREATER THAN ISSUE DATE | Legal Exp Date (LEGAL.EXP.DATE) must be after Legal Iss Date (LEGAL.ISS.DATE) |
| Birth Incorp Date | BIRTH INCORP DATE DATE CANNOT BE IN THE FUTURE | Date cannot be in the future |

## Overrides

| Field | Message | Senior authoriser |
| --- | --- | --- |
| Legal Exp Date | LEGAL DOCUMENT EXPIRED | No |
| Record | POSSIBLE DUPLICATE CUSTOMER <id> | No |

## Lifecycle

A new record is saved as INAU (waiting for authorisation) when it is committed, or as IHLD when it is put on hold. It becomes LIVE when a different user authorises it. A live record is reversed with the R function; the reversal is RNAU until it is authorised.
