# Meridian Core: user guide and demo walkthrough

This guide shows where everything is on screen and walks you through the three demo flows
click by click: **Corporate Customer → Corporate Account → Wakala Deposit**, each one entered by
a maker and approved by a checker. Part 5 (Lending) and Part 6 (Murabaha) add two illustrative flows.
Parts 1 to 6 use release **R25**. Part 7 opens release **R27**, the upgrade, and walks through what
changed.

Meridian Core is a look-alike of the Temenos T24 / Transact Browser screens, built for the
test-automation demo. It is not Temenos software, and Gulf Meridian Bank is fictional.

> **Before you start**
> - Start the app: `npm run reset && npm run start:walkthrough`, then open
>   <http://localhost:9089/r25/servlet/BrowserServlet>. The same server also runs release R27 at
>   <http://localhost:9089/r27/servlet/BrowserServlet> (see [Part 7](#part-7-release-r27)).
> - Usernames and passwords are in `seed/r25/users.yaml`. They are case-sensitive.
> - You need **two people signed in at once**, a maker and a checker. Use one normal window
>   and one **private/incognito window**, or two different browsers. Signing in again in the
>   same window signs the first user out.
> - The screenshots were taken at 1440 px wide. If your window is narrower, the right-hand
>   pane may need scrolling sideways (see [Troubleshooting](#troubleshooting)).

For a screen-by-screen reference (fields, rules, menus), see [`docs/generated/r25/index.md`](../generated/r25/index.md).

---

## Part 1: Find your way around

### 1.1 Sign in

![Sign-in page](img/01-sign-in.png)

| User | Role | What they can do |
|---|---|---|
| `INPUTTER1`, `INPUTTER2` | Inputter (maker) | Create and change records, hold, validate, commit |
| `AUTHOR1`, `AUTHOR2` | Authoriser (checker) | Approve or delete records **someone else** entered |
| `SUPER1` | Senior authoriser | Like an authoriser, and can approve deals carrying a senior warning |
| `DEALER1` | Treasury dealer | Can input and authorise, never their own records |

### 1.2 The screen: three panes

After sign-in the window is split into three panes (in T24 these are HTML frames called
`banner`, `menu` and `main`). They look like one page but each pane loads on its own.

![Screen tour](img/02-screen-tour.png)

| Pane | Where | What's in it |
|---|---|---|
| **① Banner** | Top strip | The **command line** (top left) and its Go button; who you are; the **current company**; the business date; **Tools** (Change Company), Help, **Sign Off** (top right) |
| **② Menu** | Left | Two columns: **Conventional** and **Islamic**. Click a heading (▾) to fold it; click a blue item to open that screen |
| **③ Main** | Right | Every screen you open appears here: input screens, lists, errors, confirmations |

**The business date is 03 DEC 2026.** The app uses this date, not your computer's clock, for
every "today" rule. That is why dates in the walkthrough are around December 2026.

### 1.3 Two ways to open a screen

1. **Menu:** click an item in the left pane, for example *Conventional ▸ Customer ▸ Corporate Customer*.
2. **Command line:** click in the box at the top left, type a command, press **Enter**.

Both do the same thing; the menu just runs a command for you. Commands are not case-sensitive.

| Type this | What opens |
|---|---|
| `CUSTOMER,CORP I F3` | New corporate customer (F3 = "give me the next free number") |
| `CUSTOMER,CORP S 100100` | Look at customer 100100 (S = see, read-only) |
| `CUSTOMER,CORP I 100100` | Change customer 100100 (I = input) |
| `ENQ CUSTOMER.LIST` | Find Customer (a search screen) |
| `ENQ CUSTOMER.UNAUTH` | Customers waiting for approval |
| `ENQ CUSTOMER.POSITION @ID EQ 100102` | A customer's accounts and Wakala deposits |
| `ACCOUNT,CORP I F3` | New account |
| `MM.MONEY.MARKET,WAKALA I F3` | New Wakala deposit (Islamic company only) |

A command is `APPLICATION,VERSION FUNCTION ID`. The function letters you'll use:
**I** input, **S** see, **A** authorise, **D** delete, **R** reverse,
**E** list records waiting for approval, **L** list live records.

### 1.4 Changing company

The company you're working in is shown in the middle of the banner (`GMB — HEAD OFFICE`).
To change it, click **Tools ▸** at the top right, pick a company, click **Go**. The whole
window reloads.

![Tools menu with Change Company](img/03-tools-change-company.png)

| Company | Name | Use it for |
|---|---|---|
| `BH0010001` (GMB) | HEAD OFFICE | Conventional banking: customers and accounts |
| `BH0010002` (GMI) | ISLAMIC HEAD OFFICE | Islamic products: **Wakala deposits can only be entered here** |
| `GB0010001` (LDN) | LONDON | A third branch (GBP), not used in the walkthrough |

### 1.5 Reading an input screen

![A new customer screen, annotated](img/04-customer-new.png)

**Top of the screen**

- **Title line:** `Corporate Customer 100300 (HEAD OFFICE)`: the screen name, the record
  number, and the company.
- **Tabs** (`Customer`, `Audit`): the record's fields are split across tabs. *Audit* shows who
  entered and who approved the record, when, and its status.

**The toolbar** (top of the main pane). Hover over an icon to see its name. Greyed-out icons
can't be used on this screen.

| Icon | Name | What it does |
|---|---|---|
| ![](../../src/web/public/icons/commit.svg) | **Commit the deal** | Save the record and send it for approval |
| ![](../../src/web/public/icons/validate.svg) | Validate a deal | Check the fields without saving |
| ![](../../src/web/public/icons/hold.svg) | Hold | Save as a draft (status IHLD); finish it later |
| ![](../../src/web/public/icons/delete.svg) | Deletes a Deal | Delete an unapproved record |
| ![](../../src/web/public/icons/authorise.svg) | **Authorises a deal** | Approve (checker only) |
| ![](../../src/web/public/icons/reverse.svg) | Reverse | Reverse a live record (needs approval too) |
| ![](../../src/web/public/icons/return.svg) | Return to application screen | Leave the record without saving |

**Field markers**

| Marker | Meaning |
|---|---|
| Orange **★** | Mandatory: the record can't be saved without it |
| Small **red square** beside the ★ | A **hot field**: when you leave it (Tab), the screen refreshes and fills or recalculates other fields |
| ![](../../src/web/public/icons/dropdown.svg) and ![](../../src/web/public/icons/lookup.svg) | Pick from a list instead of typing (opens a small pop-up window) |
| ![](../../src/web/public/icons/plus.svg) | Add another value (some fields can hold several: several streets, several legal IDs) |
| ![](../../src/web/public/icons/calendar.svg) | Date picker. You can also just type `15 JUN 2009` or `20090615` |
| Grey text to the right of a field | The description of the code you typed (e.g. `1001` → *Corporate*) |
| `.1` after a label (`Legal ID.1`) | The first value of a field that can hold several |

**The pick-list pop-up.** Clicking ![](../../src/web/public/icons/lookup.svg) opens a small
window listing the valid codes. Click a row and it is copied into the field. Allow pop-ups for
`localhost` if your browser blocks it.

![Lookup pop-up](img/10-lookup-popup.png)

### 1.6 Four ideas that explain everything else

**1. Maker-checker.** Nothing a maker saves is real until a *different* user approves it.
A record goes through:

```
  maker commits ──►  waiting for approval  ──► checker authorises ──►  LIVE
                     status INAU, in $NAU                                in the LIVE file
                                                                         old version → $HIS
```

T24 keeps three files per application: **LIVE** (approved records), **$NAU** (changes waiting
for approval) and **$HIS** (every earlier version, for audit). Statuses you'll see:
**INAU** = input, not authorised; **IHLD** = on hold (draft); **RNAU** = reversal waiting
for approval. If the person who entered a record tries to approve it, the app refuses.

**2. The confirmation line.** A successful action shows, at the top of the main pane:

```
Txn Complete: 100300 14:24:15 03 DEC 2026 CUSTOMER,CORP I
              record time     date        screen        function (I = input, A = authorise)
```

**If you don't see `Txn Complete`, nothing was saved.**

**3. Errors versus warnings.** After you click Commit, one of three things appears:

| You see | Meaning | What to do |
|---|---|---|
| Red ✖ lines, e.g. `LANGUAGE INPUT MISSING` | **Errors.** Nothing saved | Fix each field (click the field name in the message to jump to it), commit again |
| ⚠ **Overrides** box with an **Accept Overrides** link | **Warnings.** Nothing saved *yet* | Read them, click **Accept Overrides** to save anyway |
| `Txn Complete: …` | Saved, waiting for approval | Ask the checker to authorise it |

**4. Hot fields fill the screen for you.** Typing a code in a hot field (red square) and
pressing **Tab** refreshes the screen: defaults appear, descriptions appear, amounts are
recalculated. Nothing is saved by a refresh.

---

## Part 2: Walkthrough 1, Corporate Customer

**Goal:** INPUTTER1 creates a new company customer; AUTHOR1 approves it.

### Step 1: Open a new customer (INPUTTER1)

1. Sign in as **INPUTTER1**. Check the banner says `GMB — HEAD OFFICE`.
2. In the left menu, under **Conventional ▸ Customer**, click **Corporate Customer**.
   *(Or type `CUSTOMER,CORP I F3` in the command line and press Enter.)*

A blank customer opens with the next free number, e.g. `Corporate Customer 100300 (HEAD OFFICE)`
(see the screenshot in [1.5](#15-reading-an-input-screen)).

### Step 2 (optional): See what an error looks like

Click **Commit the deal** on the empty screen. The red list shows every mandatory field you
haven't filled, and their labels turn red. This is the "error state" from the T24 screenshots.

![Errors after committing an empty customer](img/05-customer-errors.png)

### Step 3: Sector first

1. Click in **Sector**, type `1001`, press **Tab**.

The screen refreshes. Sector is a hot field: it fills **Industry, Target, Nationality,
Customer Status and Residence** with that sector's defaults, and the grey descriptions appear.
That saves you five mandatory fields.

![Sector 1001 fills five fields](img/06-customer-sector-defaults.png)

Sector codes: `1001` Corporate, `1002` Government/GRE, `1003` Financial Institution, `1004` SME.

### Step 4: Fill the rest

| Field | Example | Notes |
|---|---|---|
| Mnemonic | `DANATCO` | 3–10 characters, must start with a letter, must be unique |
| GB Short Name | `Danat Trading` | |
| GB Name 1 | `Danat Trading Company WLL` | |
| GB Street | `Building 210, Road 383` | |
| GB Town Country | `MANAMA` | Optional but realistic |
| Account Officer | `101` | Use the pick-list to see others |
| Legal ID.1 | `CR-88123-1` | A commercial registration number |
| Legal Doc Name.1 | `COMMERCIAL.REG` | Drop-down |
| Legal Iss Date.1 | `01 MAR 2024` | |
| Legal Exp Date.1 | `28 FEB 2028` | Must be after the issue date. A past date gives a warning |
| Birth Incorp Date | `15 JUN 2009` | Can't be in the future |
| Language | `1` | 1 English, 2 Arabic, 3 French |

![Customer, top half filled](img/07-customer-filled-top.png)

![Customer, bottom half filled](img/08-customer-filled-bottom.png)

> Try an industry such as `1502` (Tobacco) and press Tab: **Sharia Compliant** flips to `N`
> with *NOT SHARIA COMPLIANT* beside it. Such a customer can't take an Islamic deposit later.

### Step 5: Commit

Click **Commit the deal** (the first toolbar icon, a tick).

- Red errors? Fix and commit again.
- An **Overrides** box (e.g. `POSSIBLE DUPLICATE CUSTOMER 100100` if your Legal ID matches
  an existing customer)? Click **Accept Overrides**.
- You should end with:

![Txn Complete for the new customer](img/09-customer-txn-complete.png)

**Write down the customer number** (here `100300`). The customer is now in `$NAU` with status
`INAU`, invisible to *Find Customer* until it's approved.

### Step 6: Approve it (AUTHOR1)

1. Open a **private window**, go to the same address, sign in as **AUTHOR1**.
2. In the left menu, under **Conventional ▸ Customer**, click **Authorise/Delete Customer**.
   *(Or type `ENQ CUSTOMER.UNAUTH`.)*
3. The list shows every customer waiting for approval. Find your number. At the **right-hand
   end of its row** are two icons: **Authorise** (double tick) and **Delete** (✖).
   Click **Authorise**.

![Customers waiting for approval](img/11-authorise-customer-list.png)

4. The record opens **below the list**, read-only, with status `INAU` beside the number.
   Check it, then click **Authorises a deal** (the double tick in the record's own toolbar).

![The record opened for approval](img/12-authorise-customer-record.png)

5. You get `Txn Complete: 100300 … CUSTOMER,CORP A`. The customer is LIVE and disappears from
   the list.

![Customer authorised](img/13-authorise-customer-done.png)

> **Try the rules:** as INPUTTER1, type `CUSTOMER,CORP A 100300`: the error
> `EB-FUNT.NOT.ALLOWED.APP` means makers can't authorise. And if an authoriser ever approved a
> record they had entered themselves, T24's answer is `EB.RTN.SAME.NAME.AUTHORISER/INPUTTER`:
> one person can't be both maker and checker.

### Step 7: Find it

1. Menu **Conventional ▸ Customer ▸ Find Customer**. A search screen opens: one row per search
   field, an operator (*equals*, *like*, …) and a value. Leave everything blank to list all
   customers, or type your number next to **ID**, then click **Find**.

![Find Customer search screen](img/14-find-customer-selection.png)

![Find Customer result](img/15-find-customer-results.png)

2. **Customer Position** (`ENQ CUSTOMER.POSITION @ID EQ 100102`) shows one customer with all
   their accounts and Wakala deposits:

![Customer Position](img/16-customer-position.png)

---

## Part 3: Walkthrough 2, Corporate Account

**Goal:** open a BHD current account for the customer you just created.

1. As **INPUTTER1**: menu **Conventional ▸ Accounts ▸ Corporate Account**
   *(or `ACCOUNT,CORP I F3`)*. The title shows the new 10-digit account number; its last digit
   is a check digit.
2. **Customer:** type your customer number (e.g. `100300`) and press **Tab**. *Account Title*
   and *Short Title* fill from the customer's names. The customer must be LIVE (approved);
   otherwise you get `100300 MISSING`.
3. **Category** is already `1001` (Current Account).
4. **Currency:** type `BHD` (or USD, EUR, AED, SAR, GBP, KWD).
5. Click **Commit the deal**: `Txn Complete: <account number> … ACCOUNT,CORP I`.

![New account filled](img/17-account-filled.png)

![Account saved](img/18-account-txn-complete.png)

6. As **AUTHOR1**: menu **Conventional ▸ Accounts ▸ Authorise/Delete Account**, click
   **Authorise** at the end of the account's row, then **Authorises a deal** in the record below.

![Accounts waiting for approval](img/19-authorise-account-list.png)

---

## Part 4: Walkthrough 3, Wakala Deposit (Islamic)

**What it is:** a Wakala deposit is an Islamic term deposit. The customer appoints the bank as
agent (*wakeel*) to invest the money in Sharia-compliant business, and the bank shares the
profit. That's why the screen says **Profit Rate** rather than interest rate, and why it always
warns that the expected profit is not guaranteed.

### Step 1: Switch to the Islamic company (INPUTTER1)

If you try a Wakala deal in HEAD OFFICE, the app stops you:

![Wakala refused in the conventional company](img/20-wakala-wrong-company.png)

Click **Tools ▸** (top right), choose **GMI — ISLAMIC HEAD OFFICE**, click **Go**. The banner
now shows `GMI — ISLAMIC HEAD OFFICE`.

![Now in the Islamic company](img/21-wakala-company-switched.png)

### Step 2: Open a new deal

Menu **Islamic ▸ Treasury ▸ Wakala Deposit** *(or `MM.MONEY.MARKET,WAKALA I F3`)*.
The reference looks like `MM/26337/00001`: **MM** (money market), **26337** (the date as
year + day-of-year: 2026, day 337 = 03 Dec), then a running number.

![New Wakala deal](img/22-wakala-new.png)

### Step 3: Customer, product, currency (three hot fields)

Type each one and press **Tab** after it:

| Field | Type | What the refresh does |
|---|---|---|
| Customer | `100102` | Shows the name, and a panel on the right lists the customer's **existing Wakala deposits** |
| Product Type | `CORP.WAKALA` | Sets **Category** to `21026` *Customer Wakala Deposits* |
| Currency | `BHD` | Sets **Profit Basis** (`A` = Actual/365 for BHD; `B` = Actual/360 for USD/EUR) and fills the settlement accounts |

![After the three refreshes](img/23-wakala-refreshed.png)

The customer must be an approved, **Sharia-compliant** customer. `100113` and `100114`
(alcohol, tobacco) are refused with `CUSTOMER NOT SHARIA COMPLIANT`.

Products: `CORP.WAKALA` (min 10,000, up to 60 months, BHD/USD/AED/SAR, rate 2.00–6.00),
`GOLD.MARGIN` (USD only, min 50,000), `FI.WAKALA` (banks, min 1,000,000).

### Step 4 (optional): The Settlement tab

Click the **Settlement** tab above the fields. The three accounts the money is taken from and
paid back to were filled with the customer's BHD account. Click **Deal** to go back.

![Settlement tab](img/24-wakala-settlement-tab.png)

### Step 5: Amount, maturity, rate

| Field | Type | Notes |
|---|---|---|
| Principal | `250,000` | Below 10,000 → `PRINCIPAL BELOW MINIMUM FOR PRODUCT`; BHD allows 3 decimals |
| Start Date | (already 03 DEC 2026) | Can't be before the business date |
| Maturity Date | `3M`, then **Tab** | A tenor code: `3M` becomes `03 MAR 2027`. `12M` (months) and `90D` (days) also work. A Friday, Saturday or bank holiday gives a warning |
| Profit Rate type | `1` (already selected) | 1 = fixed rate |
| Profit Rate (Fixed) | `4.25` | Outside 2.00–6.00 → a warning only **SUPER1** can approve |

**Total Profit Amt** is calculated: 250,000 × 4.25% × 90 days ÷ 365 = **2,619.863**.

![Deal filled](img/25-wakala-filled.png)

### Step 6: Commit and accept the warning

Click **Commit the deal**. A Wakala deal always raises the warning
`EXPECTED PROFIT RATE IS NOT GUARANTEED`. Click **Accept Overrides**.

![Overrides box with Accept Overrides](img/26-wakala-overrides.png)

![Deal saved](img/27-wakala-txn-complete.png)

### Step 7: Approve it (AUTHOR1)

1. In AUTHOR1's window, switch company too: **Tools ▸ GMI — ISLAMIC HEAD OFFICE ▸ Go**.
2. Menu **Islamic ▸ Treasury ▸ Authorise/Delete Wakala**, click **Authorise** at the end of the
   deal's row, then **Authorises a deal** in the record below.

![Wakala deals waiting for approval](img/28-authorise-wakala-list.png)

![Deal authorised](img/29-authorise-wakala-done.png)

3. Check it: **Islamic ▸ Treasury ▸ Wakala Deposits by Customer**, or
   `ENQ WAKALA.LIST CUSTOMER.ID EQ 100102`.

> **Try the senior rule:** enter a deal with rate `7.5`. AUTHOR1 gets
> `OVERRIDE REQUIRES SENIOR AUTHORISER`. AUTHOR1 still has the record open, so
> AUTHOR1 clicks **Sign Off** first (otherwise SUPER1 gets `RECORD LOCKED BY AUTHOR1`).
> Then sign in as **SUPER1**, switch to `BH0010002` and approve it.

---

## Part 5: Lending (illustrative)

**What it is:** a corporate term loan, from credit limit to drawdown to repayment schedule. Every
lending screen shows a banner saying it is *modelled on standard T24 Arrangement Architecture, not
on a Bank ABC walkthrough*: a generic, plausible design, not any bank's real process. Lending works
in the conventional companies only; in ISLAMIC HEAD OFFICE you get
`APPLICATION NOT ALLOWED IN ISLAMIC COMPANY`. The lending options are in the menu group **Lending**.

### Step 1: Set the limit (inputter, then authoriser)

1. Sign in as an inputter user (INPUTTER1). Menu **Lending ▸ Limit**.
2. Type the id `100106.0010000.01` (customer, limit reference, serial) and press Enter.
3. Fill the currency (USD), the approval date (today), an expiry date after the loan will mature
   (e.g. `31 DEC 2028`), and the internal and advised amounts (1,000,000). Commit.
4. Sign in as an authoriser user (AUTHOR1). Menu **Lending ▸ Authorise/Delete Limit**, click **Authorise**
   on the row, then **Authorises a deal**.

### Step 2: Book the loan

1. As the inputter: **Lending ▸ New Loan**. Fill Customer `100106`, Product `CORPORATE.TERM.LOAN`, Currency `USD`
   (each is a hot field: press Tab so the screen refreshes).
2. Commitment tab: Amount `500,000`, Term `24M`. Principal Interest tab: Fixed Rate `7.00`.
   Limit tab: the Limit Reference is filled in for you.
3. Commit; click **Accept Overrides** if any are listed. The message is `Txn Complete: AAACT...`.
4. As the authoriser: **Lending ▸ Authorise/Delete Loan Activity**, authorise the row.

### Step 3: Disburse

1. As the inputter: **Lending ▸ Disburse Loan**. Enter the arrangement id (find it under **Loans by Customer**), then Tab.
2. Disbursement tab: Amount `200,000`. Commit.
3. As the authoriser, authorise it from **Authorise/Delete Loan Activity**. The loan's Disbursed and Undrawn amounts update.

### Step 4: See the schedule

**Lending ▸ Loans by Customer**, find the loan, click **Schedule**: 24 monthly rows, first payment 03 JAN 2027.

> **Try the negatives:** a loan for customer 100104 gives `LIMIT EXPIRED`; disbursing 2,000,000.01 on
> `AA26335A0001` gives `AMOUNT EXCEEDS UNDRAWN COMMITMENT`; a USD 3,500,000 loan for customer 100100 exceeds
> the limit, and the authoriser gets `OVERRIDE REQUIRES SENIOR AUTHORISER`. As in the Wakala walkthrough, the
> authoriser clicks **Sign Off** first, then a senior user (SUPER1) approves it.

### What is simplified

The lending screens are a teaching model, not a full loan system:

- **Only the start of a loan's life is modelled:** the limit, the new loan and its drawdowns. What
  follows in a real bank (interest accrual, repayments, rollover, restructuring, overdue handling,
  early settlement and closure) is not.
- **A loan uses the limit only once it is authorised.** A loan waiting for approval does not reserve
  any of the limit, so two pending loans can each pass the limit check even if together they exceed it.
- **The schedule assumes the whole loan is drawn on day one:** it treats the full amount as paid out
  on the arrangement's effective date, whatever has actually been disbursed.
- **With Constant payments the last instalment differs from the others.** The instalment is worked
  out from the monthly rate, but each row's interest is charged on the actual days in that month, so
  a small difference builds up and is settled in the final payment. For example, seed loan
  `AA26335A0001` pays 61,298.01 a month and 64,726.28 in the last month.

---

## Part 6: Murabaha (illustrative)

**What it is:** Islamic asset finance in three signed steps. The bank first agrees to a customer's
**asset request**, then **buys the asset** from a supplier and takes possession of it, and only then
**sells it to the customer** at cost plus an agreed profit, payable in instalments. The bank may not
sell what it does not yet own, which is why the screens come in this order. Every Murabaha screen
shows a banner saying it is *modelled on standard T24 Islamic finance (Murabaha) conventions, not on
a Bank ABC walkthrough*: a generic, plausible design, not any bank's real process.

Murabaha works in the Islamic company only. In HEAD OFFICE you get
`APPLICATION NOT ALLOWED IN CONVENTIONAL COMPANY`. The options are in the menu column **Islamic**,
group **Murabaha**. You need two people, as before: an inputter (INPUTTER1) in one window and an
authoriser (AUTHOR1) in a private window. Both switch company to `BH0010002` (see
[1.4](#14-changing-company)). The passwords are in `seed/r25/users.yaml`.

Each step is entered by the inputter, authorised by the authoriser, and only then does the next step
accept it. The record numbers below (`AR/26337/00001`, `AP/26337/00001`, `MS/26337/00001`) are what a
freshly reset database allocates; each time you open a new screen a number is used up, so on a used
database yours will be higher. Use the numbers on your own screen.

### Step 1: The asset request (inputter, then authoriser)

1. As INPUTTER1 in `BH0010002`, click **Islamic ▸ Murabaha ▸ Asset Request**. The title shows the new
   request number, `AR/26337/00001`, and the banner is under it.
2. On the **Request** tab type Customer `100102`, press Tab, wait for the refresh; type Product
   `MURABAHA.SME`, press Tab. Type Requested Tenor `12` (months) and click Promise Signed **Y**.
3. Click the **Asset** tab. Type Asset Type `EQUIPMENT`. Type Quantity `3`, press Tab; Unit Price
   `12,000`, press Tab; Currency `BHD`, press Tab; Supplier `V1001`.
4. **Asset Value** now shows `36000.000`: quantity times unit price, worked out for you.

![Request filled: asset value worked out](img/30-murabaha-request-filled.png)

5. *Optional, to see a Sharia rule:* change Asset Type to `ALCOHOL` and click **Commit the deal**. You get
   `ASSET TYPE NOT SHARIA PERMISSIBLE` and nothing is saved. Put `EQUIPMENT` back.

![A prohibited asset is refused](img/31-murabaha-request-error.png)

6. Click **Commit the deal**: `Txn Complete: AR/26337/00001 … IS.ASSET.REQUEST,MURABAHA I`.

![Request saved, waiting for authorisation](img/32-murabaha-request-txn-complete.png)

7. As AUTHOR1: **Islamic ▸ Murabaha ▸ Authorise/Delete Asset Request**, click **Authorise** on
   `AR/26337/00001`, then **Authorises a deal** (the double tick). The request is now LIVE.

### Step 2: The asset purchase (possession, cost price)

1. As INPUTTER1: **Islamic ▸ Murabaha ▸ Asset Purchase**. Type Asset Request `AR/26337/00001`
   (or click the magnifier and pick it: only requests not yet purchased are listed) and press Tab.
2. Customer, Currency, Asset Type, Supplier, Quantity and Unit Price are filled in from the request.
   Type Additional Costs `400` (delivery and fees), press Tab, then Down Payment `6,400`.
3. **Cost Price** shows `36400.000`: 3 × 12,000 plus 400. The customer's down payment must be below it.

![Purchase defaulted from the request, cost price worked out](img/33-murabaha-purchase-defaulted.png)

4. Click the **Possession** tab. Purchase Date is today. Type Possession Date `03 DEC 2026` and click
   Possession Confirmed **Y**: the bank now holds the asset. Leave it **N** if the asset has not arrived;
   such a purchase can be saved but the asset cannot be sold yet (see the negatives).

![Possession confirmed](img/34-murabaha-purchase-possession.png)

5. Click **Commit the deal**: `Txn Complete: AP/26337/00001 … IS.ASSET.PURCHASE,MURABAHA I`.

![Purchase saved](img/35-murabaha-purchase-txn-complete.png)

6. As AUTHOR1: **Islamic ▸ Murabaha ▸ Authorise/Delete Asset Purchase**, authorise `AP/26337/00001`.
   (This list starts empty: the seeded purchases are already authorised.) The request moves on to
   stage PURCHASED.

### Step 3: The Murabaha sale (profit, price, instalments)

1. As INPUTTER1: **Islamic ▸ Murabaha ▸ Murabaha Sale**. Type Asset Purchase `AP/26337/00001` and press Tab.
   Customer, Currency, Cost Price, Down Payment and Possession Date are carried over. **Financed Amount**
   shows `30000.000`: cost price 36,400 less the down payment 6,400. Sale Date is today.
2. Choose Profit Method **FLAT**, press Tab; type Profit Rate `5.00`, press Tab.
3. The screen works out the rest: **Profit Amount `1500.000`** and **Sale Price `31500.000`**.

   *Worked example:* 30,000 × 5% = 1,500 profit, so the customer owes 30,000 + 1,500 = 31,500.
   **Flat** means 5% a year on the financed amount over the whole tenor, however the balance falls
   (on 12 months that is 1,500 in total). **Reducing** works the profit out on the balance still
   owed each month, so the total profit is lower. Try **REDUCING** and watch Profit Amount change, then choose **FLAT** again and press Tab before you go on.

   Whichever method is used, the sale price is **fixed at signing**: that is what makes it a sale
   and not a loan. It never grows if the customer pays late (a late payment charity undertaking
   covers that instead, below).

![Sale: financed amount, profit and sale price worked out](img/36-murabaha-sale-computed.png)

4. Click the **Repayment** tab. Tenor `12` comes from the request, Repayment Freq is Monthly, First
   Repay Date is one month after the sale. **Instalment Amount** shows `2625.000` (31,500 ÷ 12) and
   there are 12 instalments.

![Repayment: 12 instalments of 2,625](img/37-murabaha-sale-repayment.png)

5. Click the **Settlement** tab. Settlement Account is the customer's BHD account. Click Charity
   Undertaking **Y**: the customer agrees that any late-payment penalty goes to charity, not to the bank.

![Settlement and charity undertaking](img/38-murabaha-sale-settlement.png)

6. Click **Commit the deal**: `Txn Complete: MS/26337/00001 … IS.MURABAHA.SALE,MURABAHA I`.

![Sale saved](img/39-murabaha-sale-txn-complete.png)

7. As AUTHOR1: **Islamic ▸ Murabaha ▸ Authorise/Delete Murabaha Sale**, click **Authorise** on
   `MS/26337/00001`. Before you click the double tick, look at the **Finance Ref** at the bottom of the
   Sale tab: `AA2633700001`, allocated when the sale was committed. Click **Authorises a deal**.

![The authoriser sees the finance reference](img/40-murabaha-sale-finance-ref.png)

   Authorising the sale creates the Murabaha finance `AA2633700001` and marks the asset SOLD.

### Step 4: Finance, schedule and pipeline

1. In the INPUTTER1 window type `ENQ MURABAHA.LIST CUSTOMER EQ 100102` in the command line and press Enter
   (or **Islamic ▸ Murabaha ▸ Murabaha Finances**, enter `100102` in Customer and click the submit button).
   The finance `AA2633700001` is listed: sale price `31500.000`, instalment `2625.000`, status CURRENT.
   (The Maturity Date column on this list shows `YYYYMMDD`, here `20271203`.)

![Murabaha Finances list](img/41-murabaha-finances-list.png)

2. Click the magnifier (**View**) on the row. This is the finance overview. It is **see-only**: a finance
   is created by authorising a sale and cannot be typed in or authorised on its own.

![Finance overview, illustrative banner](img/42-murabaha-finance-overview.png)

3. Go back to the list and click the **Schedule** icon: 12 monthly rows, each with principal `2500.000`,
   profit `125.000` and instalment `2625.000`; the first is due `03 JAN 2027` and the last row's
   outstanding balance is `0.000`.

![Instalment schedule](img/43-murabaha-schedule.png)

4. Type `ENQ MURABAHA.PIPELINE CUSTOMER EQ 100102`. **Murabaha Pipeline** follows every request for the
   customer through its stages: `AR/26337/00001` shows its purchase, sale and finance and the stage
   `FINANCED`. A request still waiting for authorisation shows `REQUEST UNAUTHORISED`.

![Murabaha Pipeline](img/44-murabaha-pipeline.png)

The customer position (`ENQ CUSTOMER.POSITION @ID EQ 100102`) also has a **Murabaha Finances** section.

> **Try the negatives** (all as INPUTTER1 in `BH0010002` unless stated; every seed id below exists on a reset database):
> - Asset Request with Asset Type `GOLD.BULLION`: `ASSET TYPE NOT SHARIA PERMISSIBLE`.
> - Asset Request for customer `100105` with Supplier `V1005` (that customer's own company):
>   `SUPPLIER CANNOT BE THE CUSTOMER`. The bank may not buy from the customer and sell it back ('inah).
> - Asset Request with Promise Signed `N`: `PROMISE TO PURCHASE NOT SIGNED`.
> - Asset Purchase on `AR/26336/00001` (entered but not yet authorised): `ASSET REQUEST NOT AUTHORISED`.
> - Asset Purchase on `AR/26333/00001` with Possession Confirmed left at `N`, authorised by AUTHOR1; then a
>   Murabaha Sale on that purchase gives `ASSET NOT IN BANK POSSESSION`: the bank cannot sell what it does not hold.
> - Murabaha Sale on `AP/26329/00001` (possession confirmed) with Charity Undertaking `N`:
>   `LATE PAYMENT CHARITY UNDERTAKING REQUIRED`.
> - Murabaha Sale on `AP/26322/00001`, which is already financed: `ASSET ALREADY SOLD`.
> - Type `ISLAMIC.FINANCE I AA26323D0004` in the command line: `EB-FUNT.NOT.ALLOWED.APP` (the finance is see-only).
> - Type `ENQ MURABAHA.SCHEDULE @ID EQ AA99999Z9999`: `RECORD NOT FOUND`.
> - In HEAD OFFICE (conventional), type `IS.ASSET.REQUEST,MURABAHA I F3`:
>   `APPLICATION NOT ALLOWED IN CONVENTIONAL COMPANY`.
> - A Profit Rate outside the product's band (MURABAHA.SME allows 4.00 to 9.00, e.g. `9.5`) raises the
>   warning `PROFIT RATE OUTSIDE PERMITTED RANGE`; click **Accept Overrides** and the authoriser needs a senior
>   user. As in the Wakala walkthrough, AUTHOR1 clicks **Sign Off** after the refusal, then SUPER1 approves.

### What is simplified

The Murabaha screens are a teaching model, not a full Islamic finance system:

- **Only the booking is modelled:** request, purchase, sale and the finance with its schedule. Payment of
  instalments, late-payment charges and their donation to charity, early settlement, rebates, rescheduling,
  the actual payment to the supplier and the customer's down payment are not.
- **One asset, one purchase, one sale** per request; no multiple suppliers, partial sales or commodity
  Murabaha chains with brokers.
- **Possession is a confirmation, not a process:** there are no delivery, insurance or ownership documents,
  and the bank's risk while it holds the asset is not modelled.
- **The schedule is worked out from the terms stored on the finance** (cost price, down payment, profit method,
  rate, tenor) each time you look at it, not from a stored record of instalments.
- **Only dates and amounts at the currency's decimals:** every amount is exact (no floating point), rounded
  half up.

---

## Part 7: Release R27

**What it is:** R27 is the next release of the same application, built on R25. It runs on the same
server, next to R25, with its own database, so anything you do in one release is not seen in the
other. Most screens are unchanged; this part walks through the ones that changed. The full list is
[What's new in release R27](../generated/r27/whats-new-r27.md), and the screen-by-screen reference
for R27 is [`docs/generated/r27/index.md`](../generated/r27/index.md).

The users and passwords are the same as in R25 (`seed/r25/users.yaml`). The business date is still
03 DEC 2026. The record numbers below are what a freshly reset database allocates (`npm run reset`
resets both releases).

### 7.1 Open R27

1. Open <http://localhost:9089/r27/servlet/BrowserServlet>. R25 stays where it was, at
   <http://localhost:9089/r25/servlet/BrowserServlet>.
2. The sign-in box has **Release R27** above it (R25 shows Release R25).

![R27 sign-in page](img/45-r27-sign-in.png)

3. Sign in as **INPUTTER1**. The banner shows `R27` next to *Meridian Core*. Everything else (menu,
   command line, Tools ▸, Sign Off) is where it was in R25.

### 7.2 What looks different

| Where | R25 | R27 |
|---|---|---|
| Corporate Customer | Short Name label `GB Short Name` | `Customer Short Name` |
| Corporate Customer | Nationality on the **Customer** tab | On a new **Regulatory** tab, with a new mandatory **Tax Residence** |
| Wakala Deposit | CORP.WAKALA minimum 10,000 | Minimum **25,000** |
| Wakala Deposit | — | A deposit above 5,000,000 raises `DEPOSIT EXCEEDS 5,000,000 — TREASURY APPROVAL`, which only a senior authoriser can approve |
| Murabaha Asset Request | — | New mandatory **Sharia Approval Ref** on the Request tab |
| Toolbar | Validate icon named `Validate a deal` | Named `Validate` (hover over the icon to see it) |

### 7.3 Corporate customer on R27 (INPUTTER1)

1. As INPUTTER1 (HEAD OFFICE), menu **Conventional ▸ Customer ▸ Corporate Customer**
   *(or `CUSTOMER,CORP I F3`)*. A blank customer opens, `Corporate Customer 100300 (HEAD OFFICE)`.
   The second field is now **Customer Short Name**, a **Regulatory** tab sits next to *Customer*, and
   Nationality is no longer on the first tab.

![R27 customer screen: renamed label, Regulatory tab, Validate icon](img/46-r27-customer-new.png)

2. Fill the customer as in [Part 2, Steps 3 and 4](#step-3-sector-first): Sector `1001` and **Tab**
   (it still fills Nationality, now on the Regulatory tab), Mnemonic `QAMARCO`, Customer Short Name
   `Qamar Trading`, GB Name 1 `Qamar Trading Company WLL`, GB Street `Building 12, Road 1701`,
   GB Town Country `MANAMA`, Account Officer `101`, Legal ID.1 `CR-90412-1`, Legal Doc Name.1
   `COMMERCIAL.REG`, Legal Iss Date.1 `01 MAR 2024`, Legal Exp Date.1 `28 FEB 2028`,
   Birth Incorp Date `15 JUN 2009`, Language `1`.
3. Click **Commit the deal** without opening the Regulatory tab. Nothing is saved: the red list
   shows `TAX RESIDENCE INPUT MISSING` and the screen opens the **Regulatory** tab, where
   **Tax Residence** is marked in red.

![Tax Residence missing](img/47-r27-customer-tax-missing.png)

4. On the Regulatory tab, Nationality already shows `BH` (from the sector). Type Tax Residence `BH`.

![Regulatory tab filled](img/48-r27-customer-regulatory.png)

5. Click **Commit the deal** again: `Txn Complete: 100300 … CUSTOMER,CORP I`. AUTHOR1 approves it
   exactly as in [Part 2, Step 6](#step-6-approve-it-author1).

### 7.4 Wakala on R27

Switch INPUTTER1 to the Islamic company first: **Tools ▸ GMI — ISLAMIC HEAD OFFICE ▸ Go**.

**The new minimum (25,000)**

1. Menu **Islamic ▸ Treasury ▸ Wakala Deposit**. The deal is `MM/26337/00001`.
2. Customer `100102` **Tab**, Product Type `CORP.WAKALA` **Tab**, Currency `BHD` **Tab**,
   Principal `24,999.999`, Maturity Date `3M` **Tab**, Profit Rate (Fixed) `4.25`.
3. Click **Commit the deal**: `PRINCIPAL BELOW MINIMUM FOR PRODUCT`. Nothing is saved. (The
   `EXPECTED PROFIT RATE IS NOT GUARANTEED` warning is listed too, but there is no Accept Overrides
   link while there is an error.)

![Below the R27 minimum](img/49-r27-wakala-below-minimum.png)

4. Change Principal to `25,000` and click **Commit the deal**. Only the usual warning
   `EXPECTED PROFIT RATE IS NOT GUARANTEED` is listed; click **Accept Overrides**:
   `Txn Complete: MM/26337/00001 … MM.MONEY.MARKET,WAKALA I`. 25,000 is accepted: the minimum
   itself is allowed.

**The treasury approval above 5,000,000**

5. Open a new deal (**Islamic ▸ Treasury ▸ Wakala Deposit**, `MM/26337/00002`) and fill it the same
   way with Principal `6,000,000`.
6. Click **Commit the deal**. Two warnings are listed: `DEPOSIT EXCEEDS 5,000,000 — TREASURY APPROVAL`
   (new in R27) and `EXPECTED PROFIT RATE IS NOT GUARANTEED`. Click **Accept Overrides**:
   `Txn Complete: MM/26337/00002 … MM.MONEY.MARKET,WAKALA I`.

![The treasury approval warning](img/50-r27-wakala-treasury-override.png)

7. In a private window, sign in to R27 as **AUTHOR1**, switch to `BH0010002`
   (**Tools ▸ GMI — ISLAMIC HEAD OFFICE ▸ Go**), menu **Islamic ▸ Treasury ▸ Authorise/Delete Wakala**,
   click **Authorise** on `MM/26337/00002`, then **Authorises a deal**. AUTHOR1 is refused:
   `OVERRIDE REQUIRES SENIOR AUTHORISER`. AUTHOR1 still has the record open, so click **Sign Off**
   (otherwise SUPER1 gets `RECORD LOCKED BY AUTHOR1`).

![AUTHOR1 refused: senior authoriser needed](img/51-r27-wakala-senior-refused.png)

8. In the same private window (AUTHOR1 has signed off), sign in to R27 as **SUPER1**, switch to
   `BH0010002`, and authorise `MM/26337/00002` the same way. INPUTTER1 stays signed in in the first
   window for 7.5:
   `Txn Complete: MM/26337/00002 … MM.MONEY.MARKET,WAKALA A`.

![SUPER1 authorises the deal](img/52-r27-wakala-senior-authorised.png)

### 7.5 Murabaha asset request on R27

1. As INPUTTER1 in `BH0010002`, menu **Islamic ▸ Murabaha ▸ Asset Request** (`AR/26337/00001`).
2. Fill it as in [Part 6, Step 1](#step-1-the-asset-request-inputter-then-authoriser) (Customer `100102`,
   `MURABAHA.SME`, tenor `12`, Promise Signed **Y**; Asset tab `EQUIPMENT`, 3 × `12,000`, `BHD`,
   supplier `V1001`) and click **Commit the deal**. Nothing is saved: `SHARIA APPROVAL REF INPUT MISSING`,
   and the screen opens the **Request** tab, where the new field **Sharia Approval Ref** (below
   Promise Signed) is marked in red.

![Sharia Approval Ref is mandatory](img/53-r27-murabaha-sharia-ref.png)

3. Type Sharia Approval Ref `SSB/2026/091` (the Sharia board's approval reference) and click
   **Commit the deal**: `Txn Complete: AR/26337/00001 … IS.ASSET.REQUEST,MURABAHA I`. The rest of the
   Murabaha flow (purchase, sale, finance) is as in Part 6.

---

## Troubleshooting

| Problem | Cause and fix |
|---|---|
| Clicked Commit but the record isn't in the approval list | It wasn't saved. You either had red errors, or an Overrides box and didn't click **Accept Overrides**. Only `Txn Complete` means saved |
| Can't see the Authorise / Delete icons in the list | They're at the **right-hand end** of each row. Widen the window or scroll the right pane sideways |
| Can't find "Change Company" | It's inside **Tools ▸** at the top right of the banner |
| `APPLICATION NOT ALLOWED IN CONVENTIONAL COMPANY` | Wakala and Murabaha need the Islamic company. Tools ▸ GMI — ISLAMIC HEAD OFFICE ▸ Go |
| Signing in as AUTHOR1 signed INPUTTER1 out | Same browser window shares one session. Use a private window or another browser for the second user |
| `RECORD LOCKED BY …` | Another user (or your other window) has that record open. Click Return on the other screen, or wait |
| The pick-list pop-up doesn't open | Allow pop-ups for `localhost` |
| `INVALID ID` | A typed record number doesn't fit the format (customers are numbers, accounts are 10 digits with a check digit). Use `F3` for a new number |
| Want to start again with clean data | Stop the server (Ctrl+C), run `npm run reset`, then `npm run start:walkthrough` |

---

## Regenerating the screenshots

The screenshots in `img/` are produced by a script that starts its own copy of the app on port
9289 with a throw-away database, so your running app is not touched:

```bash
npm run guide:shots
```

Rerun it after changing a screen so the guide stays accurate.
