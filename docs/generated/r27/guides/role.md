# User Role (ROLE)

User roles and the Conventional and Islamic menus they open.

## Where to find it

- Menu: Conventional ▸ Administration ▸ User Role
- Menu: Conventional ▸ Administration ▸ Role List (View from User Roles)
- Command: `ROLE S`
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
| Role Name | ROLE.NAME | text | Yes |  |  | 35 |
| Conventional Menu | CONVENTIONAL.MENU | text | No |  |  | 50 |
| Islamic Menu | ISLAMIC.MENU | text | No |  |  | 50 |

## Lifecycle

A new record is saved as INAU (waiting for authorisation) when it is committed, or as IHLD when it is put on hold. It becomes LIVE when a different user authorises it. A live record is reversed with the R function; the reversal is RNAU until it is authorised.
