# User (USER)

Users who sign on to Meridian Core. The id is the sign-on name. ROLE.TYPE decides the functions the user may run; USER.ROLE links to a ROLE record. The sign-on password is secret and is never rendered on any screen or enquiry.

## Where to find it

- Menu: Conventional ▸ Administration ▸ User
- Command: `USER S`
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
| User Name | USER.NAME | text | Yes |  |  | 35 |
| Role Type | ROLE.TYPE | select | Yes |  |  |  |
| User Role | USER.ROLE | lookup | No | ROLE |  |  |
| Default Company | COMPANY | lookup | Yes | COMPANY |  |  |
| Companies | COMPANIES | lookup | No | COMPANY |  |  |

## Lifecycle

A new record is saved as INAU (waiting for authorisation) when it is committed, or as IHLD when it is put on hold. It becomes LIVE when a different user authorises it. A live record is reversed with the R function; the reversal is RNAU until it is authorised.
