# Demo test cases

These cases are written for release R25: every URL is under `/r25/` (for example `http://localhost:9089/r25/servlet/BrowserServlet`).

Thirteen test cases for demonstrating Meridian Core, run against T24-style corporate banking flows: sign-in, customer onboarding, maker-checker, accounts, Islamic Wakala deposits and Murabaha asset finance. They cover the happy path and the business rules a corporate bank tests most: mandatory data, duplicates, Sharia screening, segregation of duties, company restrictions, profit calculation, override approval and the Murabaha purchase-before-sale rules.

Every case is also automated, one-to-one, in [test/e2e/demo.spec.js](../../test/e2e/demo.spec.js) (test names start with `DEMO-TC-01` … `DEMO-TC-13`). All thirteen pass, so the expected results below are what the application actually does.

New to the screens? Read the [user guide](../guide/README.md) first. It shows where the menu, command line, toolbar icons and **Tools ▸** are.

## Before you run them

- **Database:** start from a freshly reset database so the IDs match: stop the app, run `npm run reset`, then `npm run start:walkthrough`. On a used database the IDs (`1003xx`, `MM/26337/0000n`) will differ, but the behaviour is the same.
- **Business date:** 03 DEC 2026. Every `Txn Complete` line shows this date.
- **Users:** `INPUTTER1` (maker), `AUTHOR1` (checker), `SUPER1` (senior checker). The passwords are in `seed/r25/users.yaml`.
- **Two users at once:** sign in to the second user in a private/incognito window. Signing in again in the same window signs the first user out.
- **Company:** you start in `BH0010001` HEAD OFFICE (conventional). Wakala and Murabaha cases switch to `BH0010002` ISLAMIC HEAD OFFICE through **Tools ▸**.
- **Hot fields** (small red square) refresh the screen when you press **Tab**. Fill a hot field, press Tab, and wait for the refresh before typing in the next field.

## Run the automated version

```bash
npx playwright test test/e2e/demo.spec.js
```

It starts its own server on port 9189 with its own data, so it does not touch your app on 9089. It takes about 25 seconds.

## Summary

| ID | Title | Module | Type | Priority |
|----|-------|--------|------|----------|
| [DEMO-TC-01](#demo-tc-01--sign-in-with-a-wrong-password-is-refused) | Sign-in with a wrong password is refused | Security | Negative | High |
| [DEMO-TC-02](#demo-tc-02--mandatory-fields-are-enforced-on-a-new-customer) | Mandatory fields are enforced on a new customer | Customer | Negative | High |
| [DEMO-TC-03](#demo-tc-03--create-a-corporate-customer-sector-defaults) | Create a corporate customer (Sector defaults) | Customer | Positive | Critical |
| [DEMO-TC-04](#demo-tc-04--duplicate-mnemonic-is-rejected) | Duplicate mnemonic is rejected | Customer | Negative | Medium |
| [DEMO-TC-05](#demo-tc-05--prohibited-industry-makes-the-customer-not-sharia-compliant) | Prohibited industry makes the customer not Sharia compliant | Customer / Sharia | Business rule | High |
| [DEMO-TC-06](#demo-tc-06--maker-checker-the-inputter-cannot-authorise-the-authoriser-can) | Maker-checker: the inputter cannot authorise, the authoriser can | Authorisation | Positive + Negative | Critical |
| [DEMO-TC-07](#demo-tc-07--an-account-needs-an-authorised-customer) | An account needs an authorised customer | Account | Positive + Negative | High |
| [DEMO-TC-08](#demo-tc-08--wakala-is-only-allowed-in-the-islamic-company) | Wakala is only allowed in the Islamic company | Wakala | Negative | High |
| [DEMO-TC-09](#demo-tc-09--book-and-authorise-a-wakala-deposit-profit-calculation) | Book and authorise a Wakala deposit (profit calculation) | Wakala | Positive | Critical |
| [DEMO-TC-10](#demo-tc-10--a-rate-outside-the-product-band-needs-a-senior-authoriser) | A rate outside the product band needs a senior authoriser | Wakala / Authorisation | Business rule | High |
| [DEMO-TC-11](#demo-tc-11--book-a-murabaha-from-request-to-finance) | Book a Murabaha from request to finance | Murabaha | Positive | Critical |
| [DEMO-TC-12](#demo-tc-12--sharia-rules-on-the-asset-request-prohibited-asset-inah-unsigned-promise) | Sharia rules on the asset request: prohibited asset, 'inah, unsigned promise | Murabaha / Sharia | Negative | High |
| [DEMO-TC-13](#demo-tc-13--an-asset-not-in-the-banks-possession-cannot-be-sold) | An asset not in the bank's possession cannot be sold | Murabaha | Business rule | High |

---

## DEMO-TC-01 — Sign-in with a wrong password is refused

| | |
|---|---|
| **Module** | Security / sign-in |
| **Type / priority** | Negative / High |
| **Pre-conditions** | The app is running; you are not signed in. |
| **Test data** | User `INPUTTER1`, a deliberately wrong password |

**Requirements:** REQ-GEN-001

| # | Action | Expected result |
|---|--------|-----------------|
| 1 | Open `http://localhost:9089/r25/servlet/BrowserServlet`. | The **Meridian Core Sign in** page shows User and Password boxes. |
| 2 | Enter `INPUTTER1` and a wrong password. Click **Sign in**. | The message `SECURITY VIOLATION` appears. You stay on the sign-in page and no menu or banner opens. |
| 3 | *(Optional)* Repeat with an unknown user such as `NOBODY`. | The same `SECURITY VIOLATION`. The app does not reveal which of user or password was wrong. |

---

## DEMO-TC-02 — Mandatory fields are enforced on a new customer

| | |
|---|---|
| **Module** | Customer (`CUSTOMER,CORP`) |
| **Type / priority** | Negative / High |
| **Pre-conditions** | Signed in as `INPUTTER1` in HEAD OFFICE. |
| **Test data** | None: commit an empty screen. |

**Requirements:** REQ-CUS-002

| # | Action | Expected result |
|---|--------|-----------------|
| 1 | In the menu, click **Corporate Customer**. | A new screen titled `Corporate Customer 1003xx (HEAD OFFICE)` opens with the next free ID. |
| 2 | Without typing anything, click the **Commit the deal** icon (tick). | A red error box lists 16 missing fields, including `MNEMONIC INPUT MISSING`, `GB SHORT NAME INPUT MISSING`, `GB NAME 1 INPUT MISSING`, `SECTOR INPUT MISSING` and `LANGUAGE INPUT MISSING`. The field labels turn red. There is no `Txn Complete` line. |
| 3 | In the command line, type `CUSTOMER,CORP E` and press Enter. | The unauthorised-customer list does **not** contain the ID from step 1: nothing was saved. |

---

## DEMO-TC-03 — Create a corporate customer (Sector defaults)

| | |
|---|---|
| **Module** | Customer (`CUSTOMER,CORP`) |
| **Type / priority** | Positive / Critical |
| **Pre-conditions** | Signed in as `INPUTTER1` in HEAD OFFICE. |

**Requirements:** REQ-CUS-001, REQ-CUS-011, REQ-GEN-011

**Test data**

| Field | Value |
|-------|-------|
| Sector | `1001` (then Tab) |
| Mnemonic | `DANATCO` |
| GB Short Name | `Danat Trading` |
| GB Name 1 | `Danat Trading WLL` |
| GB Street | `Building 210, Road 383` |
| Town/Country | `MANAMA` |
| Account Officer | `101` |
| Legal ID | `CR-DANATCO` |
| Legal Doc Name | `COMMERCIAL.REG` |
| Legal Iss Date / Legal Exp Date | `01 MAR 2024` / `28 FEB 2028` |
| Birth/Incorp Date | `15 JUN 2009` |
| Language | `1` |

| # | Action | Expected result |
|---|--------|-----------------|
| 1 | In the menu, click **Corporate Customer**. | The new customer screen opens. |
| 2 | Type `1001` in **Sector** and press **Tab**. | The screen refreshes and five fields are filled for you: **Industry**, **Target** and **Customer Status**, plus **Nationality** and **Residence** set to `BH`. |
| 3 | Fill the remaining fields from the test data. | No errors yet: fields are only checked on commit. |
| 4 | Click **Commit the deal**. | The message line shows `Txn Complete: 1003xx hh:mm:ss 03 DEC 2026 CUSTOMER,CORP I`. |
| 5 | Type `CUSTOMER,CORP E` in the command line. | The new ID is listed with status `INAU` (in the unauthorised file, waiting for a checker). |

---

## DEMO-TC-04 — Duplicate mnemonic is rejected

| | |
|---|---|
| **Module** | Customer (`CUSTOMER,CORP`) |
| **Type / priority** | Negative / Medium |
| **Pre-conditions** | Signed in as `INPUTTER1` in HEAD OFFICE. Seeded customer `100100` already uses mnemonic `GULFPETRO`. |
| **Test data** | Same as DEMO-TC-03, but Mnemonic `GULFPETRO` |

**Requirements:** REQ-CUS-004

| # | Action | Expected result |
|---|--------|-----------------|
| 1 | Open **Corporate Customer**, enter Sector `1001` + Tab, and fill every mandatory field with Mnemonic `GULFPETRO`. | The screen accepts the input. |
| 2 | Click **Commit the deal**. | The error box shows `MNEMONIC ALREADY EXISTS`. There is no `Txn Complete` line and the record is not saved. |

---

## DEMO-TC-05 — Prohibited industry makes the customer not Sharia compliant

| | |
|---|---|
| **Module** | Customer / Sharia screening |
| **Type / priority** | Business rule / High |
| **Pre-conditions** | Signed in as `INPUTTER1` in HEAD OFFICE. |
| **Test data** | Industry `1502` (Tobacco, flagged as prohibited) |

**Requirements:** REQ-CUS-012

| # | Action | Expected result |
|---|--------|-----------------|
| 1 | Open **Corporate Customer**. | **Sharia Compliant** defaults to `Y`. |
| 2 | Type `1502` in **Industry** and press **Tab**. | The screen refreshes. `Tobacco` appears next to Industry, **Sharia Compliant** switches to `N`, and `NOT SHARIA COMPLIANT` appears next to it. |

---

## DEMO-TC-06 — Maker-checker: the inputter cannot authorise, the authoriser can

| | |
|---|---|
| **Module** | Authorisation (four-eyes) |
| **Type / priority** | Positive + Negative / Critical |
| **Pre-conditions** | `INPUTTER1` has created a customer, as in DEMO-TC-03 (the automated test uses Mnemonic `MKCHKCO`). Note its ID. |

**Requirements:** REQ-GEN-004, REQ-GEN-008

| # | Action | Expected result |
|---|--------|-----------------|
| 1 | As `INPUTTER1`, type `CUSTOMER,CORP A <id>` in the command line. | Refused with `EB-FUNT.NOT.ALLOWED.APP`: an inputter cannot authorise. |
| 2 | In a private window, sign in as `AUTHOR1`. In the menu, click **Authorise/Delete Customer**. | The list shows the customer with inputter `INPUTTER1`. |
| 3 | Click the **Authorise** icon at the right end of that row. | The record opens in the lower pane, titled `Corporate Customer <id> (HEAD OFFICE)`. |
| 4 | Click the **Authorises a deal** icon (double tick). | `Txn Complete: <id> hh:mm:ss 03 DEC 2026 CUSTOMER,CORP A`. The row disappears from the list. |
| 5 | Type `ENQ CUSTOMER.LIST @ID EQ <id>`. | `Results 1 - 1 of 1`: the customer is now LIVE. |

---

## DEMO-TC-07 — An account needs an authorised customer

| | |
|---|---|
| **Module** | Account (`ACCOUNT,CORP`) |
| **Type / priority** | Positive + Negative / High |
| **Pre-conditions** | Signed in as `INPUTTER1` in HEAD OFFICE. Seeded customer `100115` is still unauthorised (INAU); seeded customer `100100` is LIVE. |

**Requirements:** REQ-ACC-002, REQ-ACC-003, REQ-ACC-004

| # | Action | Expected result |
|---|--------|-----------------|
| 1 | In the menu, click **Corporate Account**. Enter Customer `100115` and Currency `BHD`. Click **Commit the deal**. | The error box shows `100115 MISSING`: an unauthorised customer is not usable. Nothing is saved. |
| 2 | Open **Corporate Account** again. Enter Customer `100100` and press **Tab**. | The screen refreshes and **Account Title** and **Short Title** fill in from the customer. **Category** is `1001`. |
| 3 | Enter Currency `BHD` and click **Commit the deal**. | `Txn Complete: <10-digit account no> hh:mm:ss 03 DEC 2026 ACCOUNT,CORP I`. |

---

## DEMO-TC-08 — Wakala is only allowed in the Islamic company

| | |
|---|---|
| **Module** | Wakala deposit (`MM.MONEY.MARKET,WAKALA`) |
| **Type / priority** | Negative / High |
| **Pre-conditions** | Signed in as `INPUTTER1` in HEAD OFFICE (conventional). |

**Requirements:** REQ-WAK-001, REQ-GEN-002, REQ-GEN-003

| # | Action | Expected result |
|---|--------|-----------------|
| 1 | Type `MM.MONEY.MARKET,WAKALA I F3` in the command line. | Refused with `APPLICATION NOT ALLOWED IN CONVENTIONAL COMPANY`. |
| 2 | Click **Tools ▸** in the banner, choose `BH0010002`, and click **Go**. | The window reloads and the banner shows `GMI — ISLAMIC HEAD OFFICE`. |
| 3 | In the menu, click **Wakala Deposit**. | A new deal opens, titled `Wakala Deposit MM/26337/00001 (ISLAMIC HEAD OFFICE)`. |

---

## DEMO-TC-09 — Book and authorise a Wakala deposit (profit calculation)

| | |
|---|---|
| **Module** | Wakala deposit |
| **Type / priority** | Positive / Critical |
| **Pre-conditions** | `INPUTTER1` is in ISLAMIC HEAD OFFICE (DEMO-TC-08, step 2). |

**Requirements:** REQ-WAK-004, REQ-WAK-007, REQ-WAK-012, REQ-WAK-013, REQ-WAK-014, REQ-WAK-015

**Test data:** press **Tab** after each hot field (★ and red square) and wait for the refresh.

| Field | Value |
|-------|-------|
| Customer (hot) | `100102`, National Construction |
| Product Type (hot) | `CORP.WAKALA` |
| Currency (hot) | `BHD` |
| Principal | `250,000` |
| Maturity Date (hot) | `3M` (a tenor: three months) |
| Profit Rate | `4.25` |

| # | Action | Expected result |
|---|--------|-----------------|
| 1 | In the menu, click **Wakala Deposit**. Enter Customer `100102` and press Tab. | `National Construction` appears, and a side panel lists that customer's existing Wakala deposits. |
| 2 | Enter Product Type `CORP.WAKALA` and press Tab. | Category `21026` (*Customer Wakala Deposits*) is filled in. |
| 3 | Enter Currency `BHD` and press Tab. | The profit basis becomes `A` (*Actual/365*). The **Settlement** tab now has the customer's account in all three settlement fields. |
| 4 | Enter Principal `250,000`, Maturity Date `3M` and press Tab, then Profit Rate `4.25`. | Maturity Date changes to `03 MAR 2027`. |
| 5 | Click **Commit the deal**. | No errors. The warning `EXPECTED PROFIT RATE IS NOT GUARANTEED` is listed, and the expected profit shows `2619.863`, which is 250,000 × 4.25% × 90 days ÷ 365. |
| 6 | Click **Accept Overrides**. | `Txn Complete: MM/26337/00001 hh:mm:ss 03 DEC 2026 MM.MONEY.MARKET,WAKALA I`. |
| 7 | In a private window, sign in as `AUTHOR1`, switch to `BH0010002` through **Tools ▸**, and open **Authorise/Delete Wakala**. Click **Authorise** on `MM/26337/00001`, then the double tick. | `Txn Complete: MM/26337/00001 hh:mm:ss 03 DEC 2026 MM.MONEY.MARKET,WAKALA A`. The deal is LIVE. |

---

## DEMO-TC-10 — A rate outside the product band needs a senior authoriser

| | |
|---|---|
| **Module** | Wakala deposit / authorisation |
| **Type / priority** | Business rule / High |
| **Pre-conditions** | `INPUTTER1` is in ISLAMIC HEAD OFFICE. The `CORP.WAKALA` product allows profit rates 2.00–6.00. |
| **Test data** | Customer `100105`, Product `CORP.WAKALA`, Currency `USD`, Principal `100000`, Maturity `3M`, Profit Rate **`7.5`** |

**Requirements:** REQ-WAK-004, REQ-WAK-011, REQ-GEN-005, REQ-GEN-006

| # | Action | Expected result |
|---|--------|-----------------|
| 1 | Enter the deal as in DEMO-TC-09, using this test data. Click **Commit the deal**. | The warnings list `PROFIT RATE OUTSIDE PERMITTED RANGE` and `EXPECTED PROFIT RATE IS NOT GUARANTEED`. |
| 2 | Click **Accept Overrides**. | `Txn Complete: MM/26337/00001 … MM.MONEY.MARKET,WAKALA I`. The deal waits for authorisation. |
| 3 | As `AUTHOR1` in ISLAMIC HEAD OFFICE, open **Authorise/Delete Wakala** and try to authorise `MM/26337/00001`. | Refused with `OVERRIDE REQUIRES SENIOR AUTHORISER`. The deal stays unauthorised. |
| 4 | `AUTHOR1` clicks **Sign Off**. | The record is released. While AUTHOR1 still has it open, other users get `RECORD LOCKED BY AUTHOR1`. |
| 5 | Sign in as `SUPER1`, switch to `BH0010002`, and authorise `MM/26337/00001` from **Authorise/Delete Wakala**. | `Txn Complete: MM/26337/00001 … MM.MONEY.MARKET,WAKALA A`. The deal is LIVE. |

---

## DEMO-TC-11 — Book a Murabaha from request to finance

| | |
|---|---|
| **Module** | Murabaha (illustrative) |
| **Type / priority** | Positive / Critical |
| **Pre-conditions** | `INPUTTER1` is in ISLAMIC HEAD OFFICE (DEMO-TC-08, step 2). `AUTHOR1` is signed in, in a private window, also in ISLAMIC HEAD OFFICE. |

**Requirements:** REQ-MUR-001, REQ-MUR-002, REQ-MUR-014, REQ-MUR-016, REQ-MUR-029, REQ-MUR-030, REQ-MUR-034, REQ-MUR-035

**Test data:** press **Tab** after each hot field and wait for the refresh.

| Step | Field | Value |
|------|-------|-------|
| Request | Customer, Product | `100102`, `MURABAHA.SME` |
| Request | Requested Tenor, Promise Signed | `12`, `Y` |
| Request, Asset tab | Asset Type, Quantity, Unit Price, Currency, Supplier | `EQUIPMENT`, `3`, `12,000`, `BHD`, `V1001` |
| Purchase | Additional Costs, Down Payment | `400`, `6,400` |
| Purchase, Possession tab | Possession Date, Possession Confirmed | `03 DEC 2026`, `Y` |
| Sale | Profit Method, Profit Rate, Charity Undertaking | `FLAT`, `5.00`, `Y` |

| # | Action | Expected result |
|---|--------|-----------------|
| 1 | Menu **Islamic ▸ Murabaha ▸ Asset Request**. Fill the request as above. | The title shows `AR/26337/00001`; Asset Value shows `36000.000`. |
| 2 | Click **Commit the deal**. | `Txn Complete: AR/26337/00001 hh:mm:ss 03 DEC 2026 IS.ASSET.REQUEST,MURABAHA I`. |
| 3 | As `AUTHOR1`, open **Authorise/Delete Asset Request**, authorise `AR/26337/00001`. | `Txn Complete: AR/26337/00001 … A`. |
| 4 | As `INPUTTER1`, open **Asset Purchase**, enter Asset Request `AR/26337/00001`, press Tab. Enter Additional Costs `400`, press Tab, then Down Payment `6,400`. | Supplier, Quantity and Unit Price are filled from the request; Cost Price shows `36400.000`. |
| 5 | On the **Possession** tab enter Possession Date `03 DEC 2026`, Possession Confirmed `Y`. Commit, then authorise as `AUTHOR1` from **Authorise/Delete Asset Purchase**. | `Txn Complete: AP/26337/00001 … I`, then `… A`. |
| 6 | As `INPUTTER1`, open **Murabaha Sale**, enter Asset Purchase `AP/26337/00001`, press Tab. Choose Profit Method `FLAT`, press Tab, enter Profit Rate `5.00`, press Tab. | Financed Amount `30000.000`, Profit Amount `1500.000`, Sale Price `31500.000`. The **Repayment** tab shows Instalment Amount `2625.000`. |
| 7 | On the **Settlement** tab set Charity Undertaking `Y`. Commit, then authorise as `AUTHOR1` from **Authorise/Delete Murabaha Sale**. | `Txn Complete: MS/26337/00001 … I`, then `… A`. The finance `AA2633700001` is created. |
| 8 | Type `ENQ MURABAHA.LIST CUSTOMER EQ 100102` in the command line. Click **Schedule** on `AA2633700001`. | The finance shows Sale Price `31500.000`; the schedule has 12 rows, the first due `03 JAN 2027`. |
| 9 | Type `ENQ MURABAHA.PIPELINE CUSTOMER EQ 100102`. | `AR/26337/00001` has stage `FINANCED`. |

---

## DEMO-TC-12 — Sharia rules on the asset request: prohibited asset, 'inah, unsigned promise

| | |
|---|---|
| **Module** | Murabaha / Sharia |
| **Type / priority** | Negative / High |
| **Pre-conditions** | `INPUTTER1` is in ISLAMIC HEAD OFFICE. |

**Requirements:** REQ-MUR-004, REQ-MUR-005, REQ-MUR-006

| # | Action | Expected result |
|---|--------|-----------------|
| 1 | Open **Asset Request** and fill it as in DEMO-TC-11 (customer `100102`) but with Asset Type `GOLD.BULLION`. Commit. | Refused with `ASSET TYPE NOT SHARIA PERMISSIBLE`. Nothing is saved. |
| 2 | Open **Asset Request**, fill it for customer `100105` with Supplier `V1005` (the customer's own company). Commit. | Refused with `SUPPLIER CANNOT BE THE CUSTOMER`. A bank must not buy from the customer and sell back ('inah). |
| 3 | Open **Asset Request**, fill it for customer `100102` with Promise Signed `N`. Commit. | Refused with `PROMISE TO PURCHASE NOT SIGNED`. |

---

## DEMO-TC-13 — An asset not in the bank's possession cannot be sold

| | |
|---|---|
| **Module** | Murabaha |
| **Type / priority** | Business rule / High |
| **Pre-conditions** | `INPUTTER1` and `AUTHOR1` are in ISLAMIC HEAD OFFICE. The seeded request `AR/26333/00001` has no purchase yet. |

**Requirements:** REQ-MUR-020, REQ-MUR-021

| # | Action | Expected result |
|---|--------|-----------------|
| 1 | As `INPUTTER1`, open **Asset Purchase**, enter Asset Request `AR/26333/00001`, press Tab. Leave Possession Confirmed as `N`. Commit. | `Txn Complete: AP/26337/00001 … I`. |
| 2 | As `AUTHOR1`, authorise `AP/26337/00001` from **Authorise/Delete Asset Purchase**. | `Txn Complete: AP/26337/00001 … A`. The purchase is LIVE but the bank has not taken possession. |
| 3 | As `INPUTTER1`, open **Murabaha Sale**, enter Asset Purchase `AP/26337/00001`, press Tab. Profit Method `FLAT`, Profit Rate `5.00`, Charity Undertaking `Y`. Commit. | Refused with `ASSET NOT IN BANK POSSESSION`. |
