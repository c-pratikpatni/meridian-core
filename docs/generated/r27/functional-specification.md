# Gulf Meridian Bank — Wholesale Core Functional Specification, release R27

## Document control

| Item | Value |
| --- | --- |
| Document ID | FS-WCB-R27 |
| Version | 1.0 |
| Date | 03 DEC 2026 |
| Owner | Core Banking Change Office, Gulf Meridian Bank |
| Status | Approved for testing |

## Document history

| Release | Change |
| --- | --- |
| R25 | Issued |
| R27 | Added: REQ-CUS-016, REQ-MUR-037, REQ-WAK-018; Changed: REQ-CUS-002, REQ-WAK-016; Withdrawn: none |

## 1. Scope

This document specifies the functional requirements of the Gulf Meridian Bank Wholesale Core release R27. It is organised in the following chapters.

- 2. General Controls — Access, Authorisation and Audit
- 3. Corporate Customer (CIF)
- 4. Corporate Current Accounts
- 5. Wakala Deposits
- 6. Murabaha Finance
- 7. Corporate Credit Limits
- 8. Corporate Term Loans

## 2. General Controls — Access, Authorisation and Audit

This chapter covers the controls that apply to every screen of Meridian Core: how users sign on and move between the bank's legal entities, how the menu separates conventional and Islamic business, the four-eyes (maker-checker) principle, record locking, the audit trail kept on every record, and the maintenance of static data and system administration records. These controls support the bank's operational risk framework and the regulator's expectation that no single user can both originate and approve a transaction.

### REQ-GEN-001 — User sign-on and failed sign-on handling

The system shall admit a user only when the sign-on name and password match an active user record. On any failed sign-on the system shall display the single message SECURITY VIOLATION and shall not indicate whether the sign-on name or the password was wrong.

| Type | Priority | Source |
| --- | --- | --- |
| Security | High | BRD-SEC-01 §2.1 |

Acceptance criteria

1. Sign-on as INPUTTER1 with an incorrect password displays SECURITY VIOLATION; the user remains on the sign-on page and no menu or banner is opened.
2. Sign-on with an unknown user name such as NOBODY displays the same SECURITY VIOLATION message, worded identically.
3. A successful sign-on opens the menu and banner in the user's default company (HEAD OFFICE, BH0010001, for INPUTTER1).

### REQ-GEN-002 — Switching between companies

The system shall allow a signed-on user to change the active company to any company in the user's permitted company list without signing on again, and shall show the active company in the banner at all times.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | BRD-SEC-01 §2.4 |

Acceptance criteria

1. INPUTTER1 selects BH0010002 from the Tools menu in the banner; the window reloads and the banner shows GMI — ISLAMIC HEAD OFFICE.
2. Only the companies held in the user's Companies list (BH0010001, BH0010002 and GB0010001 for INPUTTER1) are offered.
3. A request to switch to a company outside the user's list leaves the active company unchanged.

### REQ-GEN-003 — Conventional and Islamic menus

The system shall present conventional and Islamic business functions in separate menu columns, and shall refuse input or authorisation of an Islamic-only transaction in a conventional company and of a conventional-only transaction in an Islamic company. Viewing an existing record shall remain possible in either company.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | FSD-GEN-02 §3.1 |

Acceptance criteria

1. The menu shows two columns headed Conventional and Islamic; Wakala Deposit appears only under Islamic ▸ Treasury.
2. Entering MM.MONEY.MARKET,WAKALA I while signed on to HEAD OFFICE is refused with APPLICATION NOT ALLOWED IN CONVENTIONAL COMPANY.
3. The same command entered in ISLAMIC HEAD OFFICE opens a new Wakala deal.

### REQ-GEN-004 — Maker-checker authorisation

The system shall hold every new, amended or reversed record in the unauthorised file until it is authorised by a second user. A user shall never be able to authorise a record that the same user last input.

| Type | Priority | Source |
| --- | --- | --- |
| Security | High | BRD-SEC-01 §3.2 |

Acceptance criteria

1. A customer committed by INPUTTER1 is listed by CUSTOMER,CORP E with status INAU and is not yet available to other transactions.
2. INPUTTER1 entering CUSTOMER,CORP A for that customer is refused with EB-FUNT.NOT.ALLOWED.APP.
3. An attempt to authorise a record by the user recorded as its last inputter is refused with EB.RTN.SAME.NAME.AUTHORISER/INPUTTER.
4. AUTHOR1 authorises the customer; the message line shows Txn Complete with function A and the customer becomes LIVE.

### REQ-GEN-005 — Senior authorisation of senior overrides

Where a record has been committed with an override that is designated as requiring senior approval, the system shall permit only a user holding the Senior Authoriser role to authorise it.

| Type | Priority | Source |
| --- | --- | --- |
| Security | High | BRD-SEC-01 §3.4 |

Acceptance criteria

1. AUTHOR1 attempting to authorise a Wakala deal carrying the override PROFIT RATE OUTSIDE PERMITTED RANGE is refused with OVERRIDE REQUIRES SENIOR AUTHORISER, and the deal remains unauthorised.
2. SUPER1 authorises the same deal and it becomes LIVE.
3. A record without a senior override can be authorised by AUTHOR1.

### REQ-GEN-006 — Record locking

The system shall lock a record to the user who opens it for input, authorisation, deletion or reversal, and shall refuse other users with the message RECORD LOCKED BY followed by the holding user. The lock shall be released when the holder completes the action, leaves the record or signs off, and shall lapse after 30 minutes of inactivity.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | Medium | FSD-GEN-02 §4.3 |

Acceptance criteria

1. While AUTHOR1 has Wakala deal MM/26337/00001 open for authorisation, SUPER1 opening the same deal receives RECORD LOCKED BY AUTHOR1.
2. After AUTHOR1 signs off, SUPER1 can open and authorise the deal.
3. Viewing the deal in See mode is not blocked by the lock.

### REQ-GEN-007 — Audit trail on every record

The system shall stamp every committed record with its inputter, the date and time of input, the company code and a current version number, shall stamp the authoriser on authorisation, and shall keep each superseded authorised version in history.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | BRD-SEC-01 §5.1 |

Acceptance criteria

1. A new customer committed by INPUTTER1 in HEAD OFFICE shows INPUTTER 1_INPUTTER1_BROWSERTC, CO.CODE BH0010001 and CURR.NO 1.
2. After AUTHOR1 authorises it, AUTHORISER shows 1_AUTHOR1_BROWSERTC.
3. Amending the live customer as INPUTTER1 and authorising it as AUTHOR1 raises CURR.NO to 2, INPUTTER shows 2_INPUTTER1_BROWSERTC and AUTHORISER shows 2_AUTHOR1_BROWSERTC.

### REQ-GEN-008 — Functions permitted by role

The system shall determine the functions a user may perform from the user's role type. Inputters may input, hold, verify, see, delete records awaiting authorisation and run lists and enquiries; Authorisers and Senior Authorisers may authorise, reverse, see, delete and run lists and enquiries; Treasury Dealers hold both rights (input, hold, verify, authorise, see, delete and run lists and enquiries) but, like everyone, never authorise a record they last input. Any other function shall be refused with EB-FUNT.NOT.ALLOWED.APP.

| Type | Priority | Source |
| --- | --- | --- |
| Security | High | BRD-SEC-01 §3.1 |

Acceptance criteria

1. INPUTTER1 (role type INPUTTER) using function A on any application is refused with EB-FUNT.NOT.ALLOWED.APP.
2. AUTHOR1 (role type AUTHORISER) using function I on any application is refused with EB-FUNT.NOT.ALLOWED.APP.
3. AUTHOR1 can reverse a live record, which is then held with status RNAU for authorisation.
4. DEALER1 (role type DEALER) can input a record and authorise a record input by another user; authorising a customer DEALER1 input is refused with EB.RTN.SAME.NAME.AUTHORISER/INPUTTER.

### REQ-GEN-009 — Static data maintained under maker-checker

The system shall maintain the Sector code table under the same input and authorisation cycle as business records, and a new or amended sector shall take effect only once authorised.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | Medium | FSD-GEN-02 §6.2 |

Acceptance criteria

1. A new sector 1005 input by INPUTTER1 is listed under Authorise/Delete Sector with status INAU.
2. Until it is authorised, a customer committed with Sector 1005 is rejected with 1005 MISSING.
3. After AUTHOR1 authorises it, sector 1005 appears in the Sector List and can be used on a customer.

### REQ-GEN-010 — Administration records opened for viewing

The Company, User and User Role administration screens shall open from the Administration menu in See mode, so that reviewing system administration records cannot by accident amend them. User passwords shall never be displayed.

| Type | Priority | Source |
| --- | --- | --- |
| Security | Medium | BRD-SEC-01 §6.1 |

Acceptance criteria

1. Administration ▸ Company opens the Company screen in See mode; viewing BH0010002 shows ISLAMIC HEAD OFFICE with Islamic Y.
2. Administration ▸ User opens the User screen in See mode; viewing AUTHOR1 shows Role Type AUTHORISER and the permitted companies, and no password field is shown.
3. Administration ▸ User Role opens the User Role screen in See mode; Role List lists the roles with their Conventional and Islamic menus.

### REQ-GEN-011 — Transaction completion message and business date

On every successful input, authorisation, deletion or reversal the system shall confirm the action with a completion line giving the record id, the time, the bank's business date, the application and version, and the function. All date checks and defaults shall use the bank's business date rather than the workstation date.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | Medium | FSD-GEN-02 §4.1 |

Acceptance criteria

1. Committing a new customer on business date 03 DEC 2026 shows Txn Complete followed by the customer id, the time, 03 DEC 2026 and CUSTOMER,CORP I.
2. Authorising it shows the same line ending CUSTOMER,CORP A.
3. Dates defaulted by the system on business date 03 DEC 2026 show 03 DEC 2026 whatever the workstation clock reads.

## 3. Corporate Customer (CIF)

The corporate customer record is the bank's single customer information file (CIF) for wholesale clients. It holds the customer's identity, legal documents, classification and Sharia screening outcome, and it is shared by every company of the bank, so a customer onboarded in HEAD OFFICE can hold accounts and Islamic deposits in ISLAMIC HEAD OFFICE. Data quality controls in this chapter protect KYC completeness, prevent duplicate customer creation and ensure that customers in prohibited industries are excluded from Islamic products.

### REQ-CUS-001 — Customer number allocation

The system shall allocate each new corporate customer the next free number in a single sequence, starting from 100300 for this release, without the user typing a number.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | BRD-CIF-03 §2.1 |

Acceptance criteria

1. The first corporate customer created in the release receives customer number 100300 and the next one 100301.
2. The screen title shows the allocated number and the active company, for example Corporate Customer 100300 (HEAD OFFICE).

### REQ-CUS-002 — Mandatory customer information

The system shall not accept a corporate customer unless the mnemonic, short name, name, street, sector, account officer, industry, target, nationality, tax residence, customer status, residence, legal ID, legal document name, legal document expiry date, date of incorporation and language are all present, and shall name each missing item in an INPUT MISSING message.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-CIF-03 §3.1 |

Acceptance criteria

1. Committing an empty customer screen lists 17 errors, including MNEMONIC INPUT MISSING, CUSTOMER SHORT NAME INPUT MISSING, SECTOR INPUT MISSING, LANGUAGE INPUT MISSING and TAX RESIDENCE INPUT MISSING.
2. Nothing is saved; the customer number does not appear in CUSTOMER,CORP E.
3. A code entered in a classification field that is not on file, for example Industry 9999, is rejected with 9999 MISSING.

### REQ-CUS-003 — Mnemonic format

The customer mnemonic shall be between 3 and 10 characters long and shall begin with a letter.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Medium | FSD-CIF-03 §4.2 |

Acceptance criteria

1. Mnemonic AB is rejected with MNEMONIC TOO FEW CHARACTERS.
2. Mnemonic DANATTRADING (12 characters) is rejected with MNEMONIC TOO MANY CHARACTERS.
3. Mnemonic 1DANAT is rejected with MNEMONIC FIRST CHARACTER MUST BE ALPHA.
4. Mnemonic DANATCO is accepted.

### REQ-CUS-004 — Mnemonic uniqueness

The system shall reject a customer whose mnemonic is already used by another customer, live or awaiting authorisation, comparing mnemonics without regard to upper or lower case.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-CIF-03 §3.3 |

Acceptance criteria

1. With customer 100100 holding mnemonic GULFPETRO, a new customer with mnemonic GULFPETRO is rejected with MNEMONIC ALREADY EXISTS and is not saved.
2. A new customer with mnemonic gulfpetro is rejected with the same message.
3. A mnemonic held only by a customer awaiting authorisation is also treated as in use.

### REQ-CUS-005 — Related customer pairs

Where a relationship to another customer is recorded, the relation code and the related customer shall both be entered; one without the other shall be rejected.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Medium | FSD-CIF-03 §4.5 |

Acceptance criteria

1. Relation Code entered without Rel Customer is rejected with an INPUT MISSING message against Rel Customer.
2. Rel Customer 100100 entered without a Relation Code is rejected with an INPUT MISSING message against Relation Code.
3. A customer with both fields blank is accepted.

### REQ-CUS-006 — No relationship to itself

The system shall not allow a customer to be recorded as related to itself.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Low | FSD-CIF-03 §4.5 |

Acceptance criteria

1. Amending customer 100100 with Rel Customer 100100 is rejected with CANNOT RELATE TO ITSELF.
2. Amending customer 100100 with Rel Customer 100101 is accepted.

### REQ-CUS-007 — Legal document validity period

The expiry date of each legal document shall be later than its issue date.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Medium | BRD-CIF-03 §3.4 |

Acceptance criteria

1. Legal Iss Date 01 MAR 2024 with Legal Exp Date 01 JAN 2024 is rejected with LEGAL EXP DATE MUST BE GREATER THAN ISSUE DATE.
2. Legal Iss Date 01 MAR 2024 with Legal Exp Date 28 FEB 2028 is accepted.

### REQ-CUS-008 — Expired legal document warning

Where a legal document has already expired at the business date, the system shall warn the user with the override LEGAL DOCUMENT EXPIRED, which the user may accept to proceed.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Medium | BRD-CIF-03 §3.4 |

Acceptance criteria

1. On business date 03 DEC 2026, Legal Exp Date 30 NOV 2026 raises the override LEGAL DOCUMENT EXPIRED.
2. Accepting the override commits the customer for authorisation with the override recorded.
3. Legal Exp Date 03 DEC 2026 raises no override.

### REQ-CUS-009 — Date of incorporation not in the future

The date of birth or incorporation shall not be later than the business date.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Medium | FSD-CIF-03 §4.3 |

Acceptance criteria

1. On business date 03 DEC 2026, Birth Incorp Date 04 DEC 2026 is rejected with DATE CANNOT BE IN THE FUTURE.
2. Birth Incorp Date 03 DEC 2026 and 15 JUN 2009 are accepted.

### REQ-CUS-010 — Possible duplicate customer warning

Before a new or amended customer is committed, the system shall warn the user with the override POSSIBLE DUPLICATE CUSTOMER followed by the existing customer number for every live customer that holds the same legal ID or the same short name, ignoring case.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-CIF-03 §3.5 |

Acceptance criteria

1. A new customer with short name gulf petrochem trading raises POSSIBLE DUPLICATE CUSTOMER 100100.
2. A new customer holding the legal ID of an existing live customer raises the override with that customer's number.
3. Accepting the override commits the customer for authorisation; a customer with a new legal ID and short name raises no override.

### REQ-CUS-011 — Classification defaults from the sector

When the sector is entered, the system shall fill the industry, target, nationality, residence and customer status from the sector's default values wherever those fields are still blank, and shall leave any value already entered unchanged.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | BRD-CIF-03 §2.3 |

Acceptance criteria

1. Entering Sector 1001 (Corporate) fills Industry 1301, Target 1, Nationality BH, Residence BH and Customer Status 1.
2. Entering Sector 1004 (SME) fills Target 2 and Customer Status 2.
3. With Industry 1201 already entered, entering Sector 1001 keeps Industry 1201.

### REQ-CUS-012 — Sharia screening by industry

The system shall mark a customer as not Sharia compliant whenever its industry is flagged as prohibited, regardless of the value entered by the user, and shall show NOT SHARIA COMPLIANT next to the field. For other industries Sharia Compliant shall default to Y.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | BRD-SHR-02 §2.2 |

Acceptance criteria

1. Entering Industry 1502 (Tobacco) sets Sharia Compliant to N and shows NOT SHARIA COMPLIANT.
2. Industry 1301 (Commodity Trading) leaves Sharia Compliant at Y.
3. A user who sets Sharia Compliant to Y on a customer in Industry 1501 (Alcoholic Beverages) has it stored as N on commit.

### REQ-CUS-013 — Distinct customer short codes

No two customer records shall share the same mnemonic; a mnemonic that differs from an existing one only in its use of capital and small letters shall be treated as already in use.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Medium | FSD-CIF-03 §4.2 |

Acceptance criteria

1. With mnemonic GULFPETRO on file, a new customer with mnemonic Gulfpetro is refused with MNEMONIC ALREADY EXISTS.
2. A new customer with mnemonic DANATCO, not used by any customer, is accepted.

### REQ-CUS-014 — Customers shared across companies

A corporate customer shall be created once and shall be available to every company of the bank, conventional and Islamic.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | BRD-CIF-03 §1.4 |

Acceptance criteria

1. Customer 100102, created in HEAD OFFICE, can be selected on a Wakala deal in ISLAMIC HEAD OFFICE.
2. Customer Position is available from both the Conventional and the Islamic menu.

### REQ-CUS-015 — Customer closure with live relationships

The system shall prevent closing a customer that has live accounts or deposits.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-CIF-03 §5.2 |

Acceptance criteria

1. An attempt to close customer 100100, which holds live BHD and USD current accounts, is refused.
2. An attempt to close customer 100102, which holds live Wakala deposits, is refused.
3. A customer with no live accounts or deposits can be closed, subject to authorisation.

### REQ-CUS-016 — Tax residence mandatory

The system shall require the country of tax residence of every corporate customer, held on the Regulatory tab of the customer record together with the nationality.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | CR-R27-02 (CRS reporting) |

Acceptance criteria

1. Committing a new customer with Tax Residence left blank is refused with TAX RESIDENCE INPUT MISSING.
2. A new customer with Tax Residence BH, entered on the Regulatory tab, is committed.
3. Customer 100100 shows Tax Residence BH, the same as its Residence.

## 4. Corporate Current Accounts

> Illustrative: this chapter is modelled on standard T24 behaviour and is not taken from the bank's own walkthrough.

Corporate current accounts are opened for authorised customers and are the settlement accounts for treasury and lending business. An account belongs to the company in which it was opened and carries a check-digit account number, so that keying errors in payment and settlement instructions are caught before posting.

### REQ-ACC-001 — Account number with check digit

The system shall allocate each new account a 10-digit account number whose last digit is a modulus-11 check digit of the first nine digits, and shall refuse a typed account number that fails the check.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | BRD-ACC-02 §2.1 |

Acceptance criteria

1. A new Corporate Account receives a 10-digit number without the user typing one.
2. The tenth digit of every allocated number equals the modulus-11 check digit of the first nine.
3. ACCOUNT,CORP I with a typed 10-digit number whose check digit is wrong is refused with INVALID ID.

### REQ-ACC-002 — Accounts only for authorised customers

The system shall open an account only for a customer that has been authorised; a customer still awaiting authorisation shall be treated as not on file.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-ACC-02 §2.2 |

Acceptance criteria

1. Customer 100115, still awaiting authorisation, is rejected with 100115 MISSING and nothing is saved.
2. Customer 100100, which is live, is accepted and the account is committed for authorisation.

### REQ-ACC-003 — Account titles from the customer

When the customer is entered, the system shall default the account title and short title from the customer's name and short name wherever they are blank.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | Medium | FSD-ACC-02 §3.1 |

Acceptance criteria

1. Entering Customer 100100 fills Account Title 1 with Gulf Petrochem Trading WLL and Short Title with Gulf Petrochem Trading.
2. A title typed by the user before the customer is entered is kept.

### REQ-ACC-004 — Account category and currency

Each account shall carry a product category, defaulting to 1001 Current Account, and a currency; both shall be codes on file.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | FSD-ACC-02 §3.2 |

Acceptance criteria

1. A new account screen shows Category 1001.
2. Committing without a currency is rejected with CURRENCY INPUT MISSING.
3. Currency XYZ is rejected with XYZ MISSING; currency BHD is accepted.

### REQ-ACC-005 — Unique account mnemonic

An account mnemonic is optional; where entered, it shall not be used by any other account, comparing without regard to upper or lower case.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Low | FSD-ACC-02 §3.4 |

Acceptance criteria

1. With an account holding mnemonic GPTBHD, a second account with mnemonic gptbhd is rejected with MNEMONIC ALREADY EXISTS.
2. An account with the mnemonic left blank is accepted.

### REQ-ACC-006 — Account owned by the opening company

An account shall belong to the company in which it was opened, recorded in its company code.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | Medium | BRD-ACC-02 §1.3 |

Acceptance criteria

1. An account opened in HEAD OFFICE carries CO.CODE BH0010001.
2. An account opened in ISLAMIC HEAD OFFICE carries CO.CODE BH0010002.

## 5. Wakala Deposits

Under a Wakala (agency) deposit the customer appoints the bank's Islamic entity as its agent to invest funds for a fixed period at an expected, not guaranteed, profit rate. Wakala deposits are booked by the Islamic treasury desk in ISLAMIC HEAD OFFICE only, under products that set the category, minimum amount, maximum tenor, permitted currencies and permitted profit-rate band. The controls in this chapter enforce the product parameters, Sharia eligibility of the customer, correct profit calculation and the availability of settlement accounts.

### REQ-WAK-001 — Islamic company only

The system shall allow Wakala deposits to be input and authorised only in an Islamic company. Existing deposits may be viewed from any company.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | BRD-TRY-07 §1.3 |

Acceptance criteria

1. In HEAD OFFICE, MM.MONEY.MARKET,WAKALA I is refused with APPLICATION NOT ALLOWED IN CONVENTIONAL COMPANY.
2. In ISLAMIC HEAD OFFICE, Treasury ▸ Wakala Deposit opens a new deal.
3. Deal MM/26330/00003 can be opened in See mode from HEAD OFFICE.

### REQ-WAK-002 — Deal reference

The system shall allocate each new Wakala deal a reference made of MM, the business date in year and day-of-year form and a five-digit sequence for that day.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | Medium | FSD-TRY-07 §2.1 |

Acceptance criteria

1. The first deal booked on business date 03 DEC 2026 is MM/26337/00001 and the next MM/26337/00002.
2. The screen title shows the reference and the company, for example Wakala Deposit MM/26337/00001 (ISLAMIC HEAD OFFICE).

### REQ-WAK-003 — Sharia-compliant customers only

The system shall reject a Wakala deposit for a customer that is not Sharia compliant.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-SHR-02 §3.1 |

Acceptance criteria

1. Customer 100108 (Nile Commercial Bank, Sharia Compliant N) is rejected with CUSTOMER NOT SHARIA COMPLIANT.
2. Customer 100102 (National Construction, Sharia Compliant Y) is accepted.

### REQ-WAK-004 — Minimum placement amount

The system shall reject a Wakala deposit whose principal is below the product minimum; a principal at least equal to the product minimum shall be accepted.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-TRY-07 §3.2 |

Acceptance criteria

1. A CORP.WAKALA deposit of exactly BHD 10,000.000 is accepted.
2. A deposit of BHD 9,999.999 is rejected with PRINCIPAL BELOW MINIMUM FOR PRODUCT.
3. An FI.WAKALA deposit of USD 999,999.99 is rejected; USD 1,000,000.00 is accepted.

### REQ-WAK-005 — Currencies permitted by the product

The deal currency shall be one of the currencies permitted for the selected product.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-TRY-07 §3.3 |

Acceptance criteria

1. A CORP.WAKALA deal in KWD is rejected with CURRENCY NOT ALLOWED FOR PRODUCT.
2. A GOLD.MARGIN deal in BHD is rejected with CURRENCY NOT ALLOWED FOR PRODUCT.
3. A CORP.WAKALA deal in USD is accepted.

### REQ-WAK-006 — Start date

The start date shall default to the business date and shall not be earlier than the business date.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | FSD-TRY-07 §2.3 |

Acceptance criteria

1. On business date 03 DEC 2026 a new deal shows Deal Date and Start Date 03 DEC 2026.
2. Start Date 02 DEC 2026 is rejected with START DATE CANNOT BE IN THE PAST.
3. Start Date 03 DEC 2026 is accepted whatever the date on the dealer's workstation.

### REQ-WAK-007 — Maturity date and tenor entry

The dealer shall be able to enter the maturity either as a date or as a tenor in months or days from the start date, and the maturity shall be later than the start date.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | FSD-TRY-07 §2.4 |

Acceptance criteria

1. With Start Date 03 DEC 2026, Maturity Date 3M becomes 03 MAR 2027 and 90D becomes 03 MAR 2027.
2. Maturity Date 03 DEC 2026 with Start Date 03 DEC 2026 is rejected with MATURITY DATE MUST BE AFTER START DATE.

### REQ-WAK-008 — Maximum tenor

The maturity shall not be later than the product's maximum tenor, counted in months from the start date.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-TRY-07 §3.4 |

Acceptance criteria

1. An FI.WAKALA deal (maximum 12 months) with Maturity Date 13M is rejected with TENOR EXCEEDS PRODUCT MAXIMUM.
2. A CORP.WAKALA deal (maximum 60 months) with Maturity Date 61M is rejected with the same message.
3. A CORP.WAKALA deal with Maturity Date 3M is accepted.

### REQ-WAK-009 — Maturity on a non-business day

A maturity date that falls on a holiday or weekend shall roll to the next business day.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | Medium | FSD-TRY-07 §2.5 |

Acceptance criteria

1. A deal entered with Maturity Date 16 DEC 2026 (National Day) is stored with maturity 20 DEC 2026, the next business day.
2. A deal entered with Maturity Date 08 JAN 2027 (a Friday) is stored with maturity 10 JAN 2027.
3. A deal maturing on Wednesday 03 MAR 2027 keeps that date.

### REQ-WAK-010 — Profit rate according to rate type

For a fixed profit rate type the dealer shall enter a profit rate, for a floating rate type a profit key, and for a no-profit rate type neither; the profit rate and the profit key shall never both be entered.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Medium | FSD-TRY-07 §2.6 |

Acceptance criteria

1. Rate type 1 (fixed) without a profit rate is rejected with an INPUT MISSING message against the profit rate.
2. Rate type 3 (floating) without a profit key is rejected with an INPUT MISSING message against the profit key.
3. Rate type 9 with a profit rate or a profit key entered is rejected with INPUT NOT ALLOWED.
4. A profit rate and a profit key entered together are rejected with ONLY ONE OF RATE OR KEY ALLOWED.

### REQ-WAK-011 — Profit rate outside the product band

Where the profit rate is outside the product's permitted band, the system shall raise the override PROFIT RATE OUTSIDE PERMITTED RANGE, and the deal shall require a senior authoriser.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-TRY-07 §3.5 |

Acceptance criteria

1. A CORP.WAKALA deal (band 2.00 to 6.00) at 7.5 raises PROFIT RATE OUTSIDE PERMITTED RANGE.
2. After the override is accepted, AUTHOR1 cannot authorise the deal and SUPER1 can.
3. A CORP.WAKALA deal at 4.25 raises no rate override.

### REQ-WAK-012 — Expected profit calculation

The system shall calculate the expected profit as principal × profit rate × number of days from start to maturity ÷ the days in the year of the profit basis (365 for Actual/365, 360 for Actual/360), rounded half up to the currency's decimal places. The profit basis shall default from the currency's day basis, and a no-profit rate type shall give zero profit.

| Type | Priority | Source |
| --- | --- | --- |
| Calculation | High | BRD-TRY-07 §4.1 |

Acceptance criteria

1. BHD 250,000.000 at 4.25 from 03 DEC 2026 to 03 MAR 2027 (90 days, Actual/365) gives expected profit 2,619.863.
2. USD 100,000.00 at 4.00 for 90 days defaults to Actual/360 and gives expected profit 1,000.00.
3. Changing the currency from USD to BHD changes the profit basis from Actual/360 to Actual/365.
4. Rate type 9 gives expected profit 0.000 on a BHD deal.

### REQ-WAK-013 — Product-driven defaults

When the product is entered, the system shall set the deal category from the product, and shall set the profit period start and end to the start and maturity dates.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | Medium | FSD-TRY-07 §2.2 |

Acceptance criteria

1. Product CORP.WAKALA sets Category 21026 (Customer Wakala Deposits).
2. Product FI.WAKALA sets Category 21028 (Interbank Wakala).
3. A deal from 03 DEC 2026 to 03 MAR 2027 shows Profit Start Dt 03 DEC 2026 and Profit End Dt 03 MAR 2027.

### REQ-WAK-014 — Settlement accounts

The system shall default the drawdown, principal liquidation and profit liquidation accounts to the customer's live account in the deal currency, and shall reject the deal when the customer has no live account in that currency.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-TRY-07 §5.1 |

Acceptance criteria

1. Customer 100102 in BHD fills all three settlement accounts with 1000000060.
2. Customer 100102 in AED is rejected with NO SETTLEMENT ACCOUNT FOR CUSTOMER IN AED.
3. A settlement account of another customer or currency is replaced by the customer's own account in the deal currency.

### REQ-WAK-015 — Customer's existing deposits shown to the dealer

When the customer is entered, the system shall show the dealer a side panel of that customer's other Wakala deposits, live and awaiting authorisation, with reference, currency, principal, maturity and status.

| Type | Priority | Source |
| --- | --- | --- |
| Usability | Medium | FSD-TRY-07 §6.1 |

Acceptance criteria

1. Entering Customer 100102 shows the panel Existing Wakala Deposits — National Construction, listing MM/26330/00003 with currency BHD, principal 250000 and maturity 25 FEB 2027.
2. A deposit awaiting authorisation is listed with its record status.
3. The deal on the screen is not listed in its own panel.

### REQ-WAK-016 — Wakala product parameters

Each Wakala product shall define its category, minimum amount, maximum tenor, permitted currencies and profit-rate band, and deposits booked under a product must exceed the product minimum amount.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | Medium | BRD-TRY-07 §6.4 |

Acceptance criteria

1. CORP.WAKALA has category 21026, minimum 25,000, maximum tenor 60 months, currencies BHD, USD, AED and SAR, and profit-rate band 2.00 to 6.00.
2. GOLD.MARGIN has category 21027, minimum 50,000, maximum tenor 24 months, currency USD only, and band 1.00 to 4.00.
3. FI.WAKALA has category 21028, minimum 1,000,000, maximum tenor 12 months, currencies USD and BHD, and band 3.00 to 6.50.

### REQ-WAK-017 — Deal validation performance

Deal validation shall respond quickly.

| Type | Priority | Source |
| --- | --- | --- |
| Usability | Medium | BRD-TRY-07 §7.2 |

Acceptance criteria

1. Validation results are shown to the dealer without noticeable delay.

### REQ-WAK-018 — Treasury approval for large deposits

The system shall raise the override DEPOSIT EXCEEDS 5,000,000 — TREASURY APPROVAL on a Wakala deposit whose principal is above 5,000,000 in the deal currency. A deposit carrying this override shall be authorised only by a senior authoriser.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | CR-R27-05 (Treasury limits) |

Acceptance criteria

1. A CORP.WAKALA deposit of BHD 5,000,000.000 raises no treasury approval override.
2. A deposit of BHD 5,000,000.001 or BHD 6,000,000.000 raises DEPOSIT EXCEEDS 5,000,000 — TREASURY APPROVAL.
3. AUTHOR1 authorising the BHD 6,000,000.000 deposit is refused with OVERRIDE REQUIRES SENIOR AUTHORISER; SUPER1 authorises it.

## 6. Murabaha Finance

> Illustrative: this chapter is modelled on standard T24 behaviour and is not taken from the bank's own walkthrough.

A Murabaha is a cost-plus sale: the bank buys an asset that the customer has asked for and then sells it to the customer at its cost plus an agreed profit, payable in instalments. It is booked in three maker-checker steps in the Islamic company only: the customer's asset request, the bank's purchase of the asset from a supplier, and the sale to the customer, which creates the finance. This chapter covers the three steps, the finance and the reference tables behind them. The controls in it keep every request within Sharia principles (a permissible asset, a signed promise to purchase, a supplier that is not the customer itself) and within the parameters of the Murabaha product. The purchase must then follow an authorised request, once, with dates and a down payment that make sense, and the sale must follow an authorised purchase of an asset the bank owns and holds: an asset is never sold before it is in the bank's possession. Once a later step refers to a record, the record can no longer be amended.

### REQ-MUR-001 — Islamic company only

The system shall allow the Murabaha steps (asset request, asset purchase and Murabaha sale) to be input and authorised only in an Islamic company. Existing records may be viewed from any company.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | BRD-ISL-09 §1.3 |

Acceptance criteria

1. In HEAD OFFICE, IS.ASSET.REQUEST,MURABAHA I is refused with APPLICATION NOT ALLOWED IN CONVENTIONAL COMPANY.
2. In ISLAMIC HEAD OFFICE, IS.ASSET.REQUEST,MURABAHA I opens a new request; so does Islamic ▸ Murabaha ▸ Asset Request in the menu.
3. Request AR/26333/00001 can be opened in See mode from HEAD OFFICE.
4. In HEAD OFFICE, IS.ASSET.PURCHASE,MURABAHA I and IS.MURABAHA.SALE,MURABAHA I are refused with the same message.

### REQ-MUR-002 — Asset request reference

The system shall allocate each new asset request a reference made of AR, the business date in year and day-of-year form and a five-digit sequence for that day.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | Medium | FSD-ISL-09 §2.1 |

Acceptance criteria

1. The first request entered on business date 03 DEC 2026 is AR/26337/00001 and the next AR/26337/00002.
2. The screen title shows the reference and the company, for example Murabaha Asset Request AR/26337/00001 (ISLAMIC HEAD OFFICE).
3. The new request appears in Islamic ▸ Murabaha ▸ Authorise/Delete Asset Request under that reference until it is authorised.

### REQ-MUR-003 — Sharia-compliant customers only

The system shall reject an asset request for a customer that is not Sharia compliant.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-SHR-02 §3.1 |

Acceptance criteria

1. Customer 100113 (Gulf Spirits Distribution, Sharia Compliant N) is rejected with CUSTOMER NOT SHARIA COMPLIANT.
2. Customer 100102 (National Construction, Sharia Compliant Y) is accepted.

### REQ-MUR-004 — Sharia-permissible assets only

The system shall reject an asset request whose asset type is not marked Sharia permissible. Gold bullion shall be treated as not permissible, because a deferred sale of gold is not allowed.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-SHR-02 §4.2 |

Acceptance criteria

1. Asset type ALCOHOL (Alcoholic Beverages) is rejected with ASSET TYPE NOT SHARIA PERMISSIBLE; so are TOBACCO, PORK and GOLD.BULLION.
2. Asset types EQUIPMENT, VEHICLES, RAW.MATERIALS, LME.ALUMINIUM, LME.COPPER and BUILDING.MATERIALS are accepted.

### REQ-MUR-005 — Supplier cannot be the customer

The system shall reject an asset request whose supplier is a vendor that is also the requesting customer, so that the customer cannot sell the bank an asset the bank then sells back to the customer (an 'Inah sale).

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-SHR-02 §4.4 |

Acceptance criteria

1. Customer 100105 (Gulf Commodities) with supplier V1005 (Gulf Commodities Trading House, customer 100105) is rejected with SUPPLIER CANNOT BE THE CUSTOMER.
2. Customer 100102 with supplier V1005 is accepted.
3. Customer 100105 with supplier V1004 (Thames Metals Brokerage) is accepted.

### REQ-MUR-006 — Promise to purchase

The system shall require the customer's promise to purchase to be signed before an asset request is accepted. The promise shall default to not signed.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-SHR-02 §5.1 |

Acceptance criteria

1. A new request shows Promise Signed N.
2. A request with Promise Signed N is rejected with PROMISE TO PURCHASE NOT SIGNED.
3. The same request with Promise Signed Y is accepted.

### REQ-MUR-007 — Minimum asset value

The asset value of a request shall be at least the minimum amount of the selected product; a value equal to the minimum shall be accepted.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-ISL-09 §3.2 |

Acceptance criteria

1. A MURABAHA.SME request for 2 units at BHD 5,000.000 (value BHD 10,000.000) is accepted.
2. The same request at BHD 4,999.999 per unit (value BHD 9,999.998) is rejected with ASSET VALUE BELOW MINIMUM FOR PRODUCT.
3. A COMMODITY.MURABAHA request of USD 249,999.99 is rejected with the same message; USD 250,000.00 is accepted.

### REQ-MUR-008 — Currencies permitted by the product

The request currency shall be one of the currencies permitted for the selected product.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-ISL-09 §3.3 |

Acceptance criteria

1. A MURABAHA.SME request in SAR is rejected with CURRENCY NOT ALLOWED FOR PRODUCT.
2. A COMMODITY.MURABAHA request in BHD is rejected with the same message.
3. A MURABAHA.CORP request in SAR is accepted.

### REQ-MUR-009 — Maximum tenor

The requested tenor, in months, shall not exceed the maximum tenor of the selected product.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-ISL-09 §3.4 |

Acceptance criteria

1. A MURABAHA.SME request (maximum 60 months) with Requested Tenor 61 is rejected with TENOR EXCEEDS PRODUCT MAXIMUM; Requested Tenor 60 is accepted.
2. A MURABAHA.CORP request (maximum 84 months) with Requested Tenor 85 is rejected with the same message.
3. A COMMODITY.MURABAHA request (maximum 36 months) with Requested Tenor 37 is rejected with the same message.

### REQ-MUR-010 — Quantity, unit price and tenor above zero

The quantity, the unit price and the requested tenor of a request shall each be greater than zero.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Medium | FSD-ISL-09 §2.4 |

Acceptance criteria

1. Quantity 0 is rejected with QUANTITY MUST BE GREATER THAN ZERO.
2. Unit Price 0 is rejected with UNIT PRICE MUST BE GREATER THAN ZERO.
3. Requested Tenor 0 is rejected with REQUESTED TENOR MUST BE GREATER THAN ZERO.

### REQ-MUR-011 — Asset value and request stage

The system shall calculate the asset value as the quantity times the unit price, rounded half up to the decimal places of the request currency, and shall reject a unit price with more decimal places than the currency allows. A new request shall show the stage REQUESTED.

| Type | Priority | Source |
| --- | --- | --- |
| Calculation | High | FSD-ISL-09 §2.2 |

Acceptance criteria

1. 3 units at BHD 12,000 give Asset Value 36000.000 and Stage REQUESTED.
2. 200.5 units at USD 2,450.00 give Asset Value 491225.00.
3. A USD Unit Price of 1.0005 is rejected with UNIT PRICE TOO MANY DECIMALS FOR CURRENCY.
4. 0.5 units at BHD 0.001 give Asset Value 0.001 (0.0005 rounded half up).

### REQ-MUR-012 — Murabaha reference tables

The system shall hold the asset types, the vendors and the Murabaha products as reference tables. Each asset type shall be marked Sharia permissible or not; a vendor may carry the customer number under which it is also a customer; each product shall define its category, minimum amount, maximum tenor, permitted currencies and profit-rate band.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | Medium | BRD-ISL-09 §6.4 |

Acceptance criteria

1. Asset types ALCOHOL, TOBACCO, PORK and GOLD.BULLION are marked not permissible; the other six are permissible.
2. Vendors V1001 to V1005 exist, and only V1005 carries a customer number (100105).
3. MURABAHA.SME has category 21060, minimum 10,000, maximum tenor 60 months, currencies BHD and USD, and band 4.00 to 9.00.
4. MURABAHA.CORP has category 21061, minimum 100,000, maximum tenor 84 months, currencies BHD, USD, SAR and AED, and band 3.00 to 8.00.
5. COMMODITY.MURABAHA has category 21062, minimum 250,000, maximum tenor 36 months, currency USD only, and band 2.50 to 6.00.

### REQ-MUR-013 — Amending and reversing a request

An authorised asset request may be amended until a purchase, authorised or not, refers to it; after that the amendment shall be refused. An asset request shall never be reversed once authorised.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | FSD-ISL-09 §3.1 |

Acceptance criteria

1. Request AR/26333/00001, which no purchase refers to, can be opened for amendment with IS.ASSET.REQUEST,MURABAHA I AR/26333/00001. View on the Islamic ▸ Murabaha ▸ Murabaha Pipeline row shows it read-only.
2. Once an asset purchase refers to a request, amending it is refused with ASSET REQUEST ALREADY PURCHASED.
3. AUTHOR1 reversing an authorised request is refused with EB-FUNT.NOT.ALLOWED.APP.

### REQ-MUR-014 — Purchase only against an authorised request

The system shall allow an asset purchase only against an asset request that is authorised, meaning live and with no unauthorised amendment pending. A request that exists only unauthorised, or that has a pending amendment, shall be refused, and a request that does not exist shall be reported as missing.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | FSD-ISL-09 §3.2 |

Acceptance criteria

1. A purchase on the unauthorised request AR/26336/00001 is rejected with ASSET REQUEST NOT AUTHORISED.
2. After AR/26333/00001 is amended and left unauthorised, a purchase on it is rejected with ASSET REQUEST NOT AUTHORISED.
3. A purchase on AR/26999/00009 is rejected with ASSET REQUEST AR/26999/00009 MISSING.
4. A purchase on the authorised request AR/26333/00001 is accepted.

### REQ-MUR-015 — One purchase per request

The system shall allow at most one asset purchase, authorised or not, for an asset request. A second purchase on a request that another purchase holds shall be rejected. The purchase that holds the request may itself be amended.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | FSD-ISL-09 §3.2 |

Acceptance criteria

1. A purchase on AR/26326/00001, which AP/26329/00001 holds, is rejected with ASSET REQUEST ALREADY PURCHASED.
2. While a new purchase AP/26337/00001 on AR/26333/00001 awaits authorisation, a second purchase on the same request is rejected with ASSET REQUEST ALREADY PURCHASED.
3. AP/26337/00001 can be re-opened, changed and committed again without that message.

### REQ-MUR-016 — Purchase defaults and cost price

The system shall default the supplier, quantity and unit price of a purchase from its asset request, again whenever the request is changed, and the vendor account from the supplier's payment account. It shall show the customer, currency and asset type of the request and calculate the cost price as the quantity times the unit price, rounded half up to the currency decimal places, plus the additional costs. Additional costs and down payment start at 0, the purchase date at the business date, possession confirmed at N and the stage at PURCHASED.

| Type | Priority | Source |
| --- | --- | --- |
| Calculation | High | FSD-ISL-09 §3.2 |

Acceptance criteria

1. A purchase on AR/26333/00001 shows Supplier V1001, Quantity 4, Unit Price 85000.00, Customer 100110, Currency USD and Cost Price 340000.00.
2. Additional Costs 1500 on that purchase give Cost Price 341500.00.
3. The Vendor Account is the payment account of V1001, GMB-VND-1001-0001.
4. Changing the Asset Request to AR/26326/00001 gives Supplier V1002, Quantity 10 and Unit Price 18000.000.

### REQ-MUR-017 — Purchase and possession dates

The system shall reject a purchase date in the future, a possession date before the purchase date, and, once possession is confirmed, a possession date in the future. A planned possession date in the future is accepted while possession is not confirmed.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Medium | FSD-ISL-09 §3.2 |

Acceptance criteria

1. Purchase Date 04 DEC 2026, with business date 03 DEC 2026, is rejected with PURCHASE DATE CANNOT BE IN THE FUTURE.
2. Possession Date 02 DEC 2026 with Purchase Date 03 DEC 2026 is rejected with POSSESSION DATE BEFORE PURCHASE DATE.
3. Possession Date 05 DEC 2026 with Possession Confirmed Y is rejected with POSSESSION DATE CANNOT BE IN THE FUTURE.
4. Possession Date 05 DEC 2026 with Possession Confirmed N is accepted.

### REQ-MUR-018 — Down payment below cost price

The system shall reject a down payment that is equal to or more than the cost price of the purchase, so that part of the cost is always financed.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | FSD-ISL-09 §3.2 |

Acceptance criteria

1. On a purchase with Cost Price 340000.00, Down Payment 340000.00 is rejected with DOWN PAYMENT MUST BE LESS THAN COST PRICE.
2. Down Payment 339999.99 is accepted.

### REQ-MUR-019 — Purchase supplier is not the customer

The system shall reject a purchase whose supplier is a vendor registered under the customer number of the request's customer, as on the request itself.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-SHR-02 §3.4 |

Acceptance criteria

1. On a new, authorised asset request for customer 100105 with Supplier V1004, a purchase with the Supplier changed to V1005 is rejected with SUPPLIER CANNOT BE THE CUSTOMER.
2. The same purchase with Supplier V1004 is accepted.

### REQ-MUR-020 — Authorising a purchase updates the request

The system shall, when an asset purchase is authorised, move its asset request to the stage PURCHASED with the purchase as its purchase reference, keeping the earlier version of the request in history. A purchase authorised again after an amendment shall not change the request again. If the request was bought by another purchase in the meantime the authorisation shall be refused and rolled back. A purchase can be amended until a sale refers to it, which is how possession is confirmed later, and can never be reversed. The asset request of an authorised purchase cannot be changed, so that no request is left marked as purchased by a purchase that no longer refers to it.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | FSD-ISL-09 §3.3 |

Acceptance criteria

1. After AP/26337/00001 on AR/26333/00001 is authorised, the request is at version 2 with Stage PURCHASED and Purchase Ref AP/26337/00001, and version 1 is in history.
2. Amending the purchase to confirm possession and authorising it again leaves the request at version 2 and the purchase at version 2.
3. Amending purchase AP/26322/00001, which sale MS/26323/00001 refers to, is refused with ASSET ALREADY SOLD; so is amending AP/26335/00001, which the unauthorised sale MS/26336/00001 refers to.
4. AUTHOR1 reversing an authorised purchase is refused with EB-FUNT.NOT.ALLOWED.APP.
5. Amending authorised purchase AP/26329/00001 to point at another authorised request is refused with ASSET REQUEST CANNOT BE CHANGED.

### REQ-MUR-021 — Sale only of an asset in the bank's possession

The system shall allow a Murabaha sale only on an asset purchase that is authorised, meaning live and with no unauthorised amendment pending, and whose possession is confirmed, so that the bank never sells an asset it does not own and hold. A purchase that does not exist shall be reported as missing.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-SHR-02 §5.3 |

Acceptance criteria

1. A sale on an authorised purchase with Possession Confirmed N is rejected with ASSET NOT IN BANK POSSESSION.
2. A sale on a purchase that exists only unauthorised is rejected with the same message.
3. After AP/26329/00001 is amended and left unauthorised, a sale on it is rejected with the same message.
4. A sale on AP/26999/00009 is rejected with ASSET PURCHASE AP/26999/00009 MISSING.
5. A sale on AP/26329/00001 (authorised, Possession Confirmed Y) is accepted.

### REQ-MUR-022 — One sale per purchase

The system shall allow at most one Murabaha sale, authorised or not, for an asset purchase. A sale on a purchase that is already sold, or that another sale holds, shall be rejected. The sale that holds the purchase may itself be changed while it awaits authorisation.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | FSD-ISL-09 §3.4 |

Acceptance criteria

1. A sale on AP/26322/00001, sold by MS/26323/00001, is rejected with ASSET ALREADY SOLD.
2. While a new sale MS/26337/00001 on AP/26329/00001 awaits authorisation, a second sale on the same purchase is rejected with ASSET ALREADY SOLD.
3. MS/26337/00001 can be re-opened, changed to Profit Rate 5.50 and committed again, giving Profit Amount 35750.000.

### REQ-MUR-023 — Sale defaults and carried values

The system shall show on a sale the customer, currency, cost price, down payment and possession date of its purchase. The sale date shall default to the business date, the tenor to the requested tenor of the asset request (again whenever the purchase is changed), the repayment frequency to M, the first repayment date to one repayment period after the sale date (again whenever the sale date or the frequency is changed), the settlement account to the customer's account in the currency, the charity undertaking to N and the finance reference to NEW until the sale is committed.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | FSD-ISL-09 §3.4 |

Acceptance criteria

1. A sale on AP/26329/00001 shows Customer 100102, Currency BHD, Cost Price 182500.000, Down Payment 20000.000 and Possession Date 26 NOV 2026.
2. It shows Sale Date 03 DEC 2026, Tenor 48, Repayment Freq M, First Repay Date 03 JAN 2027, Settlement Account 1000000060 and Finance Ref NEW.
3. Changing the Repayment Freq to Q gives First Repay Date 03 MAR 2027; changing the Sale Date to 10 DEC 2026 gives 10 JAN 2027.
4. A First Repay Date typed as 15 JAN 2027 is kept when another field is changed.

### REQ-MUR-024 — Sale and first repayment dates

The system shall reject a sale date before the possession date of the purchase or before the business date, and a first repayment date that is not after the sale date. When possession was confirmed without a possession date, the purchase date shall stand for the possession date.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-SHR-02 §5.4 |

Acceptance criteria

1. On AP/26329/00001 (possession 26 NOV 2026), Sale Date 25 NOV 2026 is rejected with SALE DATE BEFORE POSSESSION DATE and SALE DATE CANNOT BE IN THE PAST.
2. Sale Date 04 DEC 2026 is accepted.
3. First Repay Date equal to the Sale Date is rejected with FIRST REPAYMENT DATE MUST BE AFTER SALE DATE.
4. On a purchase authorised with Possession Confirmed Y, no possession date and Purchase Date 01 DEC 2026, Sale Date 30 NOV 2026 is rejected with SALE DATE BEFORE POSSESSION DATE and SALE DATE CANNOT BE IN THE PAST.

### REQ-MUR-025 — Tenor and repayment frequency

The tenor of a sale, in months, shall be greater than zero, a whole number of repayment periods (one month for M, three months for Q) and no more than the maximum tenor of the product of the asset request.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-ISL-09 §3.4 |

Acceptance criteria

1. Tenor 10 with Repayment Freq Q is rejected with TENOR NOT A MULTIPLE OF REPAYMENT FREQUENCY; Tenor 12 with Q is accepted.
2. On AP/26329/00001 (MURABAHA.CORP, maximum 84 months) Tenor 90 is rejected with TENOR EXCEEDS PRODUCT MAXIMUM; Tenor 84 is accepted.
3. Tenor 0 is rejected with TENOR MUST BE GREATER THAN ZERO.

### REQ-MUR-026 — Profit rate

The profit rate of a sale shall be greater than zero. A rate outside the rate band of the product of the asset request shall raise an override that only a senior authoriser can approve.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-ISL-09 §3.5 |

Acceptance criteria

1. Profit Rate 0 is rejected with PROFIT RATE MUST BE GREATER THAN ZERO.
2. On a MURABAHA.CORP sale (band 3.00 to 8.00), Profit Rate 8.50 raises the override PROFIT RATE OUTSIDE PERMITTED RANGE; 8.00 raises none.
3. AUTHOR1 authorising that sale is refused with OVERRIDE REQUIRES SENIOR AUTHORISER; SUPER1 authorises it.

### REQ-MUR-027 — Late payment charity undertaking

The system shall require the customer's undertaking to give any late payment charge to charity before a sale is accepted, since the bank may not profit from late payment. The undertaking shall default to N.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-SHR-02 §5.6 |

Acceptance criteria

1. A new sale shows Charity Undertaking N.
2. A sale with Charity Undertaking N is rejected with LATE PAYMENT CHARITY UNDERTAKING REQUIRED; with Y it is accepted.

### REQ-MUR-028 — Settlement account for the sale

The system shall reject a sale when the customer has no live account in the currency of the sale, from which the instalments would be settled.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Medium | FSD-ISL-09 §3.4 |

Acceptance criteria

1. A BHD sale for customer 100102 defaults the Settlement Account to 1000000060.
2. Without a live BHD account for the customer, the sale is rejected with NO SETTLEMENT ACCOUNT FOR CUSTOMER IN BHD.

### REQ-MUR-029 — Financed amount, profit, sale price and instalments

The system shall calculate the financed amount as the cost price less the down payment, and the profit, sale price, number of instalments, instalment amount and maturity date from the profit method, profit rate, tenor, repayment frequency and first repayment date, rounded half up to the currency decimal places. Flat profit is the financed amount times the rate times the tenor in years; reducing profit is charged each period on the principal still outstanding, at the rate times the period in years, with a level instalment. The sale price is the financed amount plus the profit. Instalments fall one repayment period apart from the first repayment date, and the maturity date is the last of them.

| Type | Priority | Source |
| --- | --- | --- |
| Calculation | High | FSD-ISL-09 §4.1 |

Acceptance criteria

1. On AP/26329/00001 the Financed Amount is BHD 162500.000.
2. FLAT at 5.00 over 48 months, monthly, gives Profit Amount 32500.000, Sale Price 195000.000, 48 instalments of 4062.500, First Repay Date 03 JAN 2027 and Maturity Date 03 DEC 2030.
3. On AP/26335/00001 (Financed Amount USD 450000.00), REDUCING at 4.75 over 12 months, quarterly, gives Profit Amount 13438.23, Sale Price 463438.23, 4 instalments of 115859.56 and Maturity Date 03 DEC 2027.
4. While the profit method is blank, the profit, sale price, instalments and maturity date are blank.

### REQ-MUR-030 — Authorising a sale creates the finance

The system shall give a sale its finance reference when it is committed, made of AA, the business date in year and day-of-year form and five characters from the same sequence as loan arrangements, so that a finance and a loan never share a reference. When the sale is authorised it shall create the Murabaha finance under that reference, with status CURRENT, the request, purchase and sale it came from, the terms of the sale and its audit trail, and shall move the purchase to stage SOLD with the sale as its sale reference and the request to stage FINANCED, keeping the earlier versions in history. If the finance already exists, or the asset was sold or left the bank's possession in the meantime, the authorisation shall be refused and rolled back.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | FSD-ISL-09 §4.2 |

Acceptance criteria

1. The first sale committed on business date 03 DEC 2026 gets Finance Ref AA2633700001; a new loan committed afterwards gets arrangement AA2633700002.
2. After that sale on AP/26329/00001 is authorised, finance AA2633700001 exists with Fin Status CURRENT and the sale's terms, the purchase is at version 2 with Stage SOLD, and request AR/26326/00001 is at version 3 with Stage FINANCED.
3. AUTHOR1 authorising the unauthorised sale MS/26336/00001 creates finance AA26336E0005 with Sale Price 463438.23.
4. If finance AA2633700001 already exists, authorising the sale is refused with FINANCE AA2633700001 ALREADY CREATED and the sale stays unauthorised.

### REQ-MUR-031 — Murabaha finance is see-only

The system shall show a Murabaha finance in See mode only; it cannot be input, amended, authorised or reversed by a user.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | Medium | FSD-ISL-09 §4.3 |

Acceptance criteria

1. ISLAMIC.FINANCE I AA26323D0004 is refused with EB-FUNT.NOT.ALLOWED.APP.
2. ISLAMIC.FINANCE S AA26323D0004 shows Fin Status CURRENT.

### REQ-MUR-032 — No amendment once a later step refers to a record

An authorised sale shall never be amended or reversed, since its finance exists. An amendment of a request or purchase that was entered before a later step came to refer to it shall be refused when it is authorised, as it would be when entered.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | FSD-ISL-09 §3.5 |

Acceptance criteria

1. Amending sale MS/26323/00001 is refused with FINANCE AA26323D0004 ALREADY CREATED.
2. AUTHOR1 reversing sale MS/26323/00001 is refused with EB-FUNT.NOT.ALLOWED.APP.
3. An amendment of AP/26329/00001 left unauthorised, then referred to by a sale that INPUTTER2 puts on hold, is refused on authorisation with ASSET ALREADY SOLD, and the purchase keeps its authorised values.
4. An amendment of AR/26333/00001 left unauthorised, then referred to by a purchase that INPUTTER2 puts on hold, is refused on authorisation with ASSET REQUEST ALREADY PURCHASED; once that purchase is deleted, the amendment is authorised.

### REQ-MUR-033 — Authorise and delete each Murabaha step from the menu

The system shall list the unauthorised asset requests, asset purchases and Murabaha sales in one Authorise/Delete screen for each step, reached from the Murabaha group of the Islamic menu. Each row opens its record in the version of its step, to be authorised or deleted.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | FSD-ISL-09 §5.1 |

Acceptance criteria

1. Islamic ▸ Murabaha ▸ Authorise/Delete Asset Request lists AR/26336/00001.
2. Islamic ▸ Murabaha ▸ Authorise/Delete Murabaha Sale lists MS/26336/00001.
3. Islamic ▸ Murabaha ▸ Authorise/Delete Asset Purchase lists no record while no purchase awaits authorisation.
4. The Murabaha group appears in the Islamic column of the menu only.

### REQ-MUR-034 — Murabaha finances and their schedule

The system shall list the live Murabaha finances by customer, product, currency or reference, and show for any finance its instalment schedule: due date, principal, profit, instalment and the deferred sale price still outstanding. The schedule shall be worked out from the terms stored on the finance. An unknown finance shall be refused with RECORD NOT FOUND and a blank reference with ID INPUT MISSING.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | FSD-ISL-09 §5.2 |

Acceptance criteria

1. Islamic ▸ Murabaha ▸ Murabaha Finances lists AA26323D0004 for customer 100111.
2. The Schedule action on that row shows 24 instalments; the first falls on 19 DEC 2026 with principal 2083.333, profit 250.000, instalment 2333.333 and outstanding 53666.667.
3. Islamic ▸ Murabaha ▸ Murabaha Schedule with AA99999Z9999 entered in the ID field (or `ENQ MURABAHA.SCHEDULE @ID EQ AA99999Z9999` on the command line) is refused with RECORD NOT FOUND, and a blank ID field with ID INPUT MISSING.

### REQ-MUR-035 — Murabaha pipeline

The system shall show every asset request, authorised or not, with the stage it has reached, worked out from the records themselves: request unauthorised, requested, purchase unauthorised, purchased, sale unauthorised or financed. It may be narrowed by customer or request reference only; any other selection shall be refused with the message <FIELD> INVALID FIELD.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | Medium | FSD-ISL-09 §5.3 |

Acceptance criteria

1. Islamic ▸ Murabaha ▸ Murabaha Pipeline lists AR/26320/00001 FINANCED, AR/26326/00001 PURCHASED, AR/26333/00001 REQUESTED, AR/26334/00001 SALE UNAUTHORISED and AR/26336/00001 REQUEST UNAUTHORISED.
2. Selecting customer 100102 lists AR/26326/00001 and AR/26336/00001 only.
3. Typing ENQ MURABAHA.PIPELINE STAGE EQ FINANCED on the command line (the selection screen offers only customer and reference) is refused with STAGE INVALID FIELD.

### REQ-MUR-036 — Murabaha finances on the customer position

The system shall show the customer's live Murabaha finances on the customer position, after the loans, with product, currency, sale price, instalment, maturity date and status.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | Medium | FSD-ISL-09 §5.4 |

Acceptance criteria

1. Customer Position for 100111 shows a Murabaha Finances section with AA26323D0004.
2. Customer Position for 100100 shows the section empty.

### REQ-MUR-037 — Sharia approval reference

The system shall require, on every Murabaha asset request, the reference of the Sharia supervisory board approval under which the request is made, of at most 20 characters.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | CR-R27-06 (Sharia governance) |

Acceptance criteria

1. Committing an asset request with Sharia Approval Ref left blank is refused with SHARIA APPROVAL REF INPUT MISSING.
2. An asset request with Sharia Approval Ref SSB/2026/010 is committed.
3. Asset request AR/26336/00001, awaiting authorisation, carries Sharia Approval Ref SSB/2026/005 and can be authorised.

## 7. Corporate Credit Limits

> Illustrative: this chapter is modelled on standard T24 behaviour and is not taken from the bank's own walkthrough.

A corporate credit limit records the amount the bank has approved to lend to a customer under a facility, the date of approval and the date the facility expires. Term loans are booked against a limit, and the limit shows at all times how much of it is committed to live loans and how much remains available. Limits are maintained by the credit administration team in a conventional company, under maker-checker, and the controls in this chapter keep each limit consistent with the loans already drawn on it.

### REQ-LIM-001 — Limit identifier

Each limit shall be identified by the customer number, the seven-digit limit reference and a two-digit serial, separated by full stops, keyed by the user. Only limit reference 0010000 (Term Lending) shall be accepted, and the customer shall be an authorised customer of the bank. The customer shall be shown on the limit from its identifier.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-CRD-04 §2.1 |

Acceptance criteria

1. Limit 100106.0010000.01 is accepted and shows Customer 100106.
2. Limit 100106.0020000.01 is rejected with LIMIT REFERENCE NOT ALLOWED.
3. Limit 100106.0010000.1 is rejected with INVALID LIMIT ID.
4. Limit 999999.0010000.01 is rejected with CUSTOMER 999999 MISSING.

### REQ-LIM-002 — Approval date

The approval date shall default to the business date and shall not be later than the business date.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Medium | FSD-CRD-04 §3.1 |

Acceptance criteria

1. A new limit opened on business date 03 DEC 2026 shows Approval Date 03 DEC 2026.
2. An approval date of 04 DEC 2026 is rejected with APPROVAL DATE CANNOT BE IN THE FUTURE.

### REQ-LIM-003 — Limit validity dates

The expiry date of a limit shall be later than its approval date, and the date until which the facility is offered to the customer, where entered, shall not be later than the expiry date.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | FSD-CRD-04 §3.2 |

Acceptance criteria

1. With Approval Date 03 DEC 2026, Expiry Date 03 DEC 2026 is rejected with EXPIRY DATE MUST BE AFTER APPROVAL DATE; 04 DEC 2026 is accepted.
2. With Expiry Date 31 DEC 2028, Offered Until 01 JAN 2029 is rejected with OFFERED UNTIL CANNOT BE AFTER EXPIRY DATE; 31 DEC 2028 is accepted.

### REQ-LIM-004 — Internal and advised amounts

The internal amount (approved by the bank) shall be greater than zero, and the advised amount (communicated to the customer) shall not exceed the internal amount.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-CRD-04 §3.1 |

Acceptance criteria

1. A BHD limit with Internal Amount 500,000 and Advised Amount 500,000.001 is rejected with ADVISED AMOUNT CANNOT EXCEED INTERNAL AMOUNT; Advised Amount 400,000 is accepted.
2. An Internal Amount of 0 is rejected with INTERNAL AMOUNT MUST BE GREATER THAN ZERO.

### REQ-LIM-005 — Limit not reduced below its commitments

The system shall refuse an amendment that reduces the internal amount below the total committed to live loans on the limit. The check shall be made on input and again on authorisation, so that loans authorised while the amendment was waiting are taken into account.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-CRD-04 §4.2 |

Acceptance criteria

1. Limit 100100.0010000.01, with USD 2,000,000.00 committed, amended to Internal Amount 1,000,000 is rejected with INTERNAL AMOUNT BELOW COMMITTED AMOUNT.
2. The same limit amended to exactly 2,000,000 is accepted.
3. An amendment to 2,500,000 entered before a further USD 600,000 loan is authorised on the limit is refused on authorisation with INTERNAL AMOUNT BELOW COMMITTED AMOUNT, and the live limit is unchanged.

### REQ-LIM-006 — Limit currency fixed while utilised

The currency of a limit shall not be changed while any live loan is committed against it.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Medium | FSD-CRD-04 §3.3 |

Acceptance criteria

1. Changing limit 100100.0010000.01, with USD 2,000,000.00 committed, from USD to BHD is rejected with CURRENCY CANNOT CHANGE ON A UTILISED LIMIT.
2. Changing the currency of limit 100103.0010000.01, with nothing committed, is accepted.

### REQ-LIM-007 — Committed and available amounts

The system shall show on each limit the total committed, being the sum of the commitment amounts of the live loans booked against it, and the available amount, being the internal amount less the total committed. Both shall be updated whenever a loan on the limit or an amendment of the limit is authorised. Loans awaiting authorisation shall not reduce the available amount.

| Type | Priority | Source |
| --- | --- | --- |
| Calculation | High | BRD-CRD-04 §4.1 |

Acceptance criteria

1. Limit 100101.0010000.01 (BHD 2,000,000) with loan AA26288B0002 of BHD 1,500,000.000 shows Total Committed 1500000.000 and Available Amount 500000.000.
2. Limit 100103.0010000.01 shows Total Committed 0.00 and Available Amount 3000000.00 while the USD 750,000.00 loan entered for customer 100103 awaits authorisation.
3. After a new USD 500,000 loan on limit 100100.0010000.01 is authorised, the limit shows Total Committed 2500000.00 and Available Amount 2500000.00.

### REQ-LIM-008 — Limit maintenance restrictions

Limits shall be input and authorised only in a conventional company; an existing limit may be viewed from any company. A limit may be amended under maker-checker but shall not be reversed.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | Medium | BRD-CRD-04 §1.3 |

Acceptance criteria

1. In ISLAMIC HEAD OFFICE, LIMIT,CORP I is refused with APPLICATION NOT ALLOWED IN ISLAMIC COMPANY.
2. In HEAD OFFICE, Lending ▸ Limit opens the limit screen.
3. AUTHOR1 reversing limit 100100.0010000.01 is refused with EB-FUNT.NOT.ALLOWED.APP.

## 8. Corporate Term Loans

> Illustrative: this chapter is modelled on standard T24 behaviour and is not taken from the bank's own walkthrough.

Corporate term loans are booked as arrangements under a lending product and against an approved credit limit. A loan is set up by a new-loan activity, which fixes the commitment, term, fixed interest rate and repayment pattern, and is drawn down by one or more disbursement activities. Each activity is input by the lending operations team and authorised by a second user; the arrangement itself is maintained only through these activities. The controls in this chapter enforce the product parameters and the credit limit, keep drawdowns within the commitment and give relationship managers a repayment schedule for every live loan.

### REQ-LEN-001 — Loan activities in conventional companies

New loans and disbursements shall be input and authorised only in a conventional company, and shall not be reversed once authorised. Each activity shall receive a reference made of AAACT, the business date in year and day-of-year form and a five-digit sequence shared by both activities.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | BRD-LND-05 §1.3 |

Acceptance criteria

1. In HEAD OFFICE, Lending ▸ New Loan opens activity AAACT2633700001 on business date 03 DEC 2026.
2. In ISLAMIC HEAD OFFICE, AA.ARRANGEMENT.ACTIVITY,LENDING.NEW I and AA.ARRANGEMENT.ACTIVITY,LENDING.DISBURSE I are refused with APPLICATION NOT ALLOWED IN ISLAMIC COMPANY.
3. A disbursement opened after that new loan receives the next reference in the same sequence.
4. AUTHOR1 reversing an authorised new-loan activity is refused with EB-FUNT.NOT.ALLOWED.APP.

### REQ-LEN-002 — Product currencies and minimum amount

The loan currency shall be one of the currencies permitted for the lending product, and the loan amount shall be at least the product minimum.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-LND-05 §3.1 |

Acceptance criteria

1. A BRIDGE.LOAN in EUR is rejected with CURRENCY NOT ALLOWED FOR PRODUCT.
2. A CORPORATE.TERM.LOAN of USD 99,999.99 is rejected with AMOUNT BELOW MINIMUM FOR PRODUCT; USD 100,000.00 is accepted.

### REQ-LEN-003 — Effective date, term and maturity

The effective date shall default to the business date and shall not be in the past. The term shall be entered as a number of days, months or years (for example 180D, 36M or 5Y), and the system shall derive the maturity date as the effective date plus the term.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | FSD-LND-05 §2.2 |

Acceptance criteria

1. A new loan on business date 03 DEC 2026 shows Effective Date 03 DEC 2026; an effective date of 02 DEC 2026 is rejected with EFFECTIVE DATE CANNOT BE IN THE PAST.
2. Term 36M from 03 DEC 2026 gives Maturity Date 03 DEC 2029, and term 5Y gives 03 DEC 2031.
3. Terms 3W and abc are rejected with INVALID TERM and no maturity date is shown.

### REQ-LEN-004 — Maximum term

The maturity date shall not fall beyond the product's maximum term, counted in months from the effective date.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-LND-05 §3.2 |

Acceptance criteria

1. A CORPORATE.TERM.LOAN (maximum 120 months) for 121M or 11Y is rejected with TERM EXCEEDS PRODUCT MAXIMUM.
2. The same loan for 120M is accepted.

### REQ-LEN-005 — Loan maturing on a non-business day

Where the maturity date falls on a weekend (Friday or Saturday) or a bank holiday, the system shall raise an override for the user to accept, keeping the maturity date as derived.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Medium | FSD-LND-05 §2.3 |

Acceptance criteria

1. A 36M loan effective 07 DEC 2026 matures on Friday 07 DEC 2029 and raises MATURITY DATE FALLS ON A HOLIDAY.
2. Once the override is accepted the loan is committed with Maturity Date 07 DEC 2029.
3. A 36M loan effective 03 DEC 2026, maturing on Monday 03 DEC 2029, raises no such override.

### REQ-LEN-006 — Interest rate within the product band

A fixed interest rate outside the product's permitted band shall raise an override that only a Senior Authoriser may approve. Interest shall accrue on an actual-day basis taken from the loan currency.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-LND-05 §3.3 |

Acceptance criteria

1. A CORPORATE.TERM.LOAN (band 3.00 to 12.00) at 13.00 or 2.99 raises INTEREST RATE OUTSIDE PERMITTED RANGE, marked as needing a senior authoriser.
2. A rate of 12.00 raises no override.
3. A USD loan shows Day Basis A/360 and a BHD loan A/365.

### REQ-LEN-007 — Repayment type and frequency

The repayment type shall be one the product permits, defaulting to the product's first type, and the repayment frequency shall default to monthly. A bullet loan, which repays its principal at maturity, shall pay interest monthly or quarterly.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Medium | FSD-LND-05 §4.1 |

Acceptance criteria

1. A CORPORATE.TERM.LOAN defaults Payment Type CONSTANT and Payment Frequency M.
2. Payment Type BULLET on a CORPORATE.TERM.LOAN is rejected with PAYMENT TYPE NOT ALLOWED FOR PRODUCT.
3. A BRIDGE.LOAN on BULLET is accepted with frequency M or Q; frequency H is rejected with PAYMENT FREQUENCY NOT ALLOWED FOR PAYMENT TYPE.

### REQ-LEN-008 — First payment date

The first payment date shall default to one repayment period after the effective date, shall be later than the effective date and shall not be later than the maturity date.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Medium | FSD-LND-05 §4.2 |

Acceptance criteria

1. A monthly loan effective 03 DEC 2026 defaults First Payment Date 03 JAN 2027; a quarterly one 03 MAR 2027.
2. A first payment date of 03 DEC 2026 is rejected with FIRST PAYMENT DATE MUST BE AFTER EFFECTIVE DATE.
3. For a loan maturing 03 DEC 2029, 04 DEC 2029 is rejected with FIRST PAYMENT DATE AFTER MATURITY DATE and 03 DEC 2029 is accepted.

### REQ-LEN-009 — Limit eligibility

Every loan shall be booked against a live credit limit of the same customer, in the loan currency, whose expiry date is after the business date. Where the customer has exactly one live limit in the loan currency, whether or not it has expired, the system shall propose it and show its available amount; an expired limit is then rejected on validation.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-CRD-04 §5.1 |

Acceptance criteria

1. A USD loan for customer 100100 proposes Limit Reference 100100.0010000.01 with Limit Available 3000000.00.
2. Limit 100103.0010000.01 on a loan for customer 100100 is rejected with LIMIT DOES NOT BELONG TO CUSTOMER.
3. A USD loan for customer 100101 on its BHD limit 100101.0010000.01 is rejected with LIMIT CURRENCY DIFFERS FROM LOAN CURRENCY.
4. A USD loan for customer 100104 proposes its only USD limit, 100104.0010000.01, which expired on 30 NOV 2026, and is rejected with LIMIT EXPIRED.
5. A limit whose expiry date is the business date, 03 DEC 2026, is rejected with LIMIT EXPIRED.
6. Limit 100100.0010000.02, which does not exist, is rejected with LIMIT 100100.0010000.02 MISSING.

### REQ-LEN-010 — Loan in excess of the available limit

Where the loan amount exceeds the available amount of the limit, the system shall raise an override stating the limit and the excess, which only a Senior Authoriser may approve.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-CRD-04 §5.2 |

Acceptance criteria

1. A USD 3,500,000 loan on limit 100100.0010000.01 (available USD 3,000,000.00) raises LIMIT 100100.0010000.01 EXCEEDED BY USD 500,000.00.
2. After the override is accepted, AUTHOR1 is refused with OVERRIDE REQUIRES SENIOR AUTHORISER and SUPER1 authorises the loan.
3. A loan of exactly USD 3,000,000 raises no excess override.

### REQ-LEN-011 — Loan maturing after the limit expires

Where the loan matures after the expiry date of its limit, the system shall raise an override for the user to accept.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Medium | BRD-CRD-04 §5.3 |

Acceptance criteria

1. A 36M BHD loan for customer 100101 from 03 DEC 2026, maturing 03 DEC 2029 on limit 100101.0010000.01 (expiring 31 DEC 2028), raises LOAN MATURITY AFTER LIMIT EXPIRY.
2. The same loan for 24M raises no such override.

### REQ-LEN-012 — Settlement accounts

The payout and payin accounts shall default to the customer's live account in the loan currency, replacing any account entered that is not the customer's in the loan currency. A loan shall not be accepted for a customer that holds no account in the loan currency.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | FSD-LND-05 §5.1 |

Acceptance criteria

1. A USD loan for customer 100100 defaults both Payout Account and Payin Account to 1000000036.
2. A EUR loan for customer 100100, which holds only BHD and USD accounts, is rejected with NO SETTLEMENT ACCOUNT FOR CUSTOMER IN EUR.
3. On a USD loan for customer 100100, a payout or payin account of another customer, or 100100's own BHD account, is replaced by 1000000036.

### REQ-LEN-013 — Arrangement created on authorisation

The system shall allocate the arrangement number when the new-loan activity is committed and shall create the live arrangement only when the activity is authorised, with the agreed terms, the commitment equal to the loan amount, nothing disbursed and status AUTH. Deleting an unauthorised new-loan activity shall create no arrangement.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | BRD-LND-05 §2.1 |

Acceptance criteria

1. Before commit the Arrangement field shows NEW; on commit the first new loan of 03 DEC 2026 is given arrangement AA2633700001.
2. No arrangement exists until the activity is authorised.
3. After AUTHOR1 authorises a USD 500,000 loan, arrangement AA2633700001 shows Commitment Amount 500000.00, Total Disbursed 0.00, Undrawn 500000.00, Arr Status AUTH and the activity reference in Orig Activity.

### REQ-LEN-014 — Drawdown of a live arrangement

A disbursement shall be entered only against a live arrangement. The system shall show the arrangement's customer, currency, commitment and undrawn amount, and shall default the payout account from the arrangement; the payout account shall belong to the arrangement's customer and be in the arrangement currency.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | FSD-LND-05 §6.1 |

Acceptance criteria

1. Arrangement AA26335A0001 shows Customer 100100, Currency USD, Commitment Amount 2000000.00, Undrawn 2000000.00 and Payout Account 1000000036.
2. Arrangement AA26336C0003, whose new loan still awaits authorisation, is rejected with ARRANGEMENT AA26336C0003 MISSING.
3. Customer 100100's BHD account as payout account on AA26335A0001 is rejected with ACCOUNT NOT FOR CUSTOMER IN USD.

### REQ-LEN-015 — Drawdown date

The drawdown date shall default to the business date, shall not be in the past, shall not be before the arrangement's effective date and shall be before its maturity date.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | Medium | FSD-LND-05 §6.2 |

Acceptance criteria

1. A drawdown dated 02 DEC 2026 on business date 03 DEC 2026 is rejected with EFFECTIVE DATE CANNOT BE IN THE PAST.
2. On a 36M loan effective 10 DEC 2026, a drawdown dated 09 DEC 2026 is rejected with DISBURSEMENT DATE BEFORE ARRANGEMENT START; 10 DEC 2026 is accepted.
3. On the same loan, maturing 10 DEC 2029, a drawdown dated 10 DEC 2029 is rejected with DISBURSEMENT DATE NOT BEFORE MATURITY DATE; 09 DEC 2029 is accepted.

### REQ-LEN-016 — Drawdown within the undrawn commitment

The drawdown amount shall be greater than zero and shall not exceed the undrawn commitment, being the commitment less the amounts already disbursed and less other drawdowns on the same arrangement awaiting authorisation. Partial drawdowns shall be allowed.

| Type | Priority | Source |
| --- | --- | --- |
| Validation | High | BRD-LND-05 §4.1 |

Acceptance criteria

1. On AA26335A0001 (undrawn USD 2,000,000.00), USD 2,000,000.01 is rejected with AMOUNT EXCEEDS UNDRAWN COMMITMENT and USD 500,000.00 is accepted.
2. An amount of 0 is rejected with AMOUNT MUST BE GREATER THAN ZERO.
3. On a USD 500,000 loan with a USD 300,000 drawdown awaiting authorisation, a second drawdown of USD 250,000 is rejected and USD 200,000 is accepted.

### REQ-LEN-017 — Arrangement updated by each drawdown

On authorisation of a drawdown the system shall add the amount to the arrangement's total disbursed, recalculate the undrawn amount and set the arrangement status to CURRENT, keeping the previous version of the arrangement in history.

| Type | Priority | Source |
| --- | --- | --- |
| Functional | High | BRD-LND-05 §4.2 |

Acceptance criteria

1. Authorising a USD 300,000 drawdown on a USD 500,000 arrangement shows Total Disbursed 300000.00, Undrawn 200000.00 and Arr Status CURRENT, with CURR.NO 2 and version 1 in history.
2. A second authorised drawdown of USD 200,000 brings Undrawn to 0.00 and CURR.NO to 3.
3. Nothing on the arrangement changes while the drawdown awaits authorisation.

### REQ-LEN-018 — Repayment schedule enquiry

The system shall provide a repayment schedule for any live arrangement, listing for each instalment the payment date, principal, interest, total due and outstanding balance. Instalments shall fall one repayment period apart from the first payment date, with the last on the maturity date clearing the balance. Principal shall be repaid in equal instalments of principal and interest (CONSTANT), equal amounts of principal (LINEAR) or in full at maturity (BULLET), and interest shall be calculated on actual days at the currency's day basis. Once any amount has been drawn the schedule shall be calculated on the total disbursed; before any drawdown it shall be projected on the commitment and marked PROJECTED – NOT YET DISBURSED.

| Type | Priority | Source |
| --- | --- | --- |
| Calculation | High | FSD-LND-05 §7.1 |

Acceptance criteria

1. Lending ▸ Loan Schedule for AA26288B0002 (LINEAR, quarterly, 5.75%) is calculated on the BHD 1,000,000.000 disbursed, not the BHD 1,500,000.000 commitment, and shows 20 instalments with no PROJECTED note; the first, on 15 JAN 2027, is principal 50000.000, interest 14493.151 and total 64493.151, and the last, on 15 OCT 2031, leaves 0.000 outstanding.
2. For AA26335A0001 (CONSTANT, monthly, nothing drawn) the schedule is marked PROJECTED – NOT YET DISBURSED and the first instalment, on 01 JAN 2027, is principal 50103.57, interest 11194.44 and total 61298.01.
3. The Schedule drill-down of Loans by Customer opens the same schedule.
4. An arrangement number that does not exist returns RECORD NOT FOUND.

### REQ-LEN-019 — Arrangement maintained only through activities

The loan arrangement shall be available for viewing only; it shall be created and changed solely by authorised loan activities.

| Type | Priority | Source |
| --- | --- | --- |
| Security | Medium | BRD-LND-05 §2.2 |

Acceptance criteria

1. AA.ARRANGEMENT I AA26335A0001 is refused with EB-FUNT.NOT.ALLOWED.APP.
2. The View drill-down of Loans by Customer opens AA26335A0001 in the Loan Arrangement Overview screen.
