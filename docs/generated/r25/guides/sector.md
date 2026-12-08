# Sector (SECTOR)

Customer sectors. The DEFAULT.* fields are the values a new customer in the sector gets when those fields are blank.

## Where to find it

- Menu: Conventional ▸ Static Data ▸ Sector
- Menu: Conventional ▸ Static Data ▸ Sector List (View from Sectors)
- Menu: Conventional ▸ Static Data ▸ Authorise/Delete Sector (View from Unauthorised Sector)
- Menu: Islamic ▸ Static Data ▸ Sector
- Menu: Islamic ▸ Static Data ▸ Authorise/Delete Sector (View from Unauthorised Sector)
- Command: `SECTOR I`
- ID format: entered by the user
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

### Main

| Label | Field | Type | Mandatory | Lookup | Default | Max length |
| --- | --- | --- | --- | --- | --- | --- |
| Description | DESCRIPTION | text | Yes |  |  | 35 |
| Short Name | SHORT.NAME | text | No |  |  |  |
| Default Industry | DEFAULT.INDUSTRY | lookup | No | INDUSTRY |  |  |
| Default Target | DEFAULT.TARGET | lookup | No | TARGET |  |  |
| Default Nationality | DEFAULT.NATIONALITY | lookup | No | COUNTRY |  |  |
| Default Residence | DEFAULT.RESIDENCE | lookup | No | COUNTRY |  |  |
| Default Customer Status | DEFAULT.CUSTOMER.STATUS | lookup | No | CUSTOMER.STATUS |  |  |

## Lifecycle

A new record is saved as INAU (waiting for authorisation) when it is committed, or as IHLD when it is put on hold. It becomes LIVE when a different user authorises it. A live record is reversed with the R function; the reversal is RNAU until it is authorised.
