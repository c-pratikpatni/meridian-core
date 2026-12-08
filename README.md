# Meridian Core (mock T24 Browser)

Meridian Core is a look-alike of the classic T24 Browser UI for the fictional
**Gulf Meridian Bank** and **Gulf Meridian Islamic Bank (E.C.)**. It exists to demo AI
testing agents against a realistic maker-checker banking screen flow. It is **not Temenos
software**, contains no Temenos or Bank ABC code, names or images, and must not be presented as such.

Two releases run side by side in one server: **R25** (`r25`: Corporate Customer, Corporate Account,
Wakala Deposit, illustrative Lending and Murabaha, enquiries, admin endpoints) and **R27** (`r27`),
the upgrade under test, built on R25 with seven documented changes
([what's new](docs/generated/r27/whats-new-r27.md)). Six deliberate defects can be switched on for
testing agents to find (see [Planted faults](#planted-faults)).

## Install and run

Requires Node 26 or later.

```
npm install
npx playwright install chromium     # only needed for npm run e2e
npm run reset                       # (re)seed both release databases under ./data
npm start
```

`npm start` serves both releases on one port; each has its own SQLite database under `DATA_DIR`:

| Release | URL | Database |
|---|---|---|
| R25 | <http://localhost:9089/r25/servlet/BrowserServlet> | `data/r25.db` |
| R27 | <http://localhost:9089/r27/servlet/BrowserServlet> | `data/r27.db` |

The sign-in page is titled "Meridian Core Sign in" and shows "Release R25" or "Release R27"; the banner
shows the release after sign-in. `npm run reset` re-seeds both databases.

**After updating an existing checkout, run `npm run reset`** (with the same `DATA_DIR`) before
`npm start`: databases created by an older version lack newer seed data such as the `DEALER1` user.
The server only fills in a missing host date by itself; it never re-seeds an existing database.

Each release keeps its own session (one cookie per release path) and its own record locks, so you
can be signed in to `/r25` and `/r27` in the same browser at the same time.

`npm start` switches every planted fault **on** (`FAULTS=all`, for the AI Lens demo). To walk the
documented flows with the intended behaviour, start with them off (the two commands are equivalent;
the first works on every platform):

```
npm run start:walkthrough
FAULTS=none npm start
```

If `npx playwright install chromium` fails with a TLS/certificate error behind a corporate proxy,
point Node at a PEM of the system roots and retry. On macOS:

```
security find-certificate -a -p /System/Library/Keychains/SystemRootCertificates.keychain > roots.pem
export NODE_EXTRA_CA_CERTS="$PWD/roots.pem"
npx playwright install chromium
```

### Environment variables

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `9089` | Listen port (one process, one port) |
| `HOST` | `0.0.0.0` | Listen address |
| `BASE_URL` | empty | Prefix for generated links; pages never contain absolute localhost URLs |
| `DATA_DIR` | `./data` | Where the SQLite files live (`r25.db`, `r27.db`) |
| `ADMIN_TOKEN` | unset (admin disabled) | Token for the admin endpoints. Unset or empty: the admin endpoints are disabled |
| `DEFAULT_RELEASE` | newest release (`r27`) | The release that `/` opens, e.g. `DEFAULT_RELEASE=r25`. Every release stays reachable at `/<release>/...` |
| `FAULTS` | `all` for `npm start` (and `node src/main.js`); `none` for `npm run start:walkthrough` and everywhere else | Planted-fault switch at start-up: `all`, `none` or a list such as `F1,F3`. Applies to every release. See [Planted faults](#planted-faults) |

Unit tests, both Playwright configurations and `npm run guide:shots` run with `FAULTS=none` unless a
test switches a fault on itself. `npm run legacy:r27` honours `FAULTS` from the environment.

`npm run reset` honours `DATA_DIR`, so reset and start with the same value.

### Scripts

- `npm test` runs the engine, web and docs unit tests (`node --test`), including the freshness and leak checks on the fed docs.
- `npm run e2e` (or `npx playwright test`) runs the Playwright suite (`test/e2e`, both releases) on its own port (9189) with its own data dir and token; it resets and starts its own server.
- `npm run docs` generates the documentation of **every** release: `docs/generated/r25/` and `docs/generated/r27/` (Markdown, `all.html`, `all.pdf`; R27 also gets `whats-new-r27.md`), and the answer-key traceability files into `docs/superpowers/answer-keys/<release>/`. `npm run docs -- --release r27` builds one release.
- `npm run docs:check` checks the requirement links and that the committed output is current for every release; it writes nothing and exits non-zero if `npm run docs` is needed.
- `npm run legacy` runs the brittle legacy regression pack (`test/legacy`) against R25 (9 pass); `npm run legacy:r27` runs the same pack against R27, where L02 to L08 fail by design (the release-impact demo: AI Lens reports which failures R27's documented changes explain). Own port 9389 and data dir. See [`test/legacy/README.md`](test/legacy/README.md).
- `npm run guide:shots` regenerates the user-guide screenshots on its own port (9289) and data dir.
- `npm run reset` re-seeds the databases of both releases. `npm start` starts the server (faults on); `npm run start:walkthrough` starts it with every fault off (same as `FAULTS=none npm start`), which is what the user guide uses.

## Users and roles

Credentials live **only** in `seed/r25/users.yaml`. They are not repeated here or in tests (tests read the seed file).

| User | Role type | Use |
|---|---|---|
| `INPUTTER1`, `INPUTTER2` | INPUTTER | Enter, validate, hold, commit |
| `AUTHOR1`, `AUTHOR2` | AUTHORISER | Authorise or delete records another user entered |
| `SUPER1` | SENIOR | Senior approver (e.g. rate-band overrides, R27 deposits above 5,000,000) |
| `DEALER1` | DEALER | Treasury dealer: input and authorise, never their own records. Starts in ISLAMIC HEAD OFFICE |

The first five can switch between the three companies: `BH0010001` HEAD OFFICE (conventional),
`BH0010002` ISLAMIC HEAD OFFICE (Islamic), `GB0010001` LONDON (conventional); DEALER1 between the first two.
The users are the same in both releases.
The business date is seeded as `03 DEC 2026` and held in the database, not the PC clock.

## Demo script

> **New to the screens?** Read the [user guide](docs/guide/README.md) first: a tour of the screen
> (panes, toolbar, field markers) and every step of the three walkthroughs with annotated screenshots.
> The steps below are the short version.
>
> **Demo test cases:** [thirteen test cases](docs/test-cases/README.md) with steps and expected results,
> automated one-to-one in `test/e2e/demo.spec.js` (`npx playwright test test/e2e/demo.spec.js`).

Sign in at the URL above. The window has three frames: `banner` (command line, Tools menu),
`menu` and `main`. Commands can be typed in the banner command line (upper or lower case)
or reached through the menu. Use two browser profiles (or one private window) so INPUTTER1 and AUTHOR1 are signed in at once.

### 1. Corporate Customer

1. Sign in as INPUTTER1 (HEAD OFFICE). Menu: Customer > Corporate Customer (or `CUSTOMER,CORP I F3`).
2. Type Sector `1001` and press Tab. The screen refreshes and defaults Industry, Nationality and Customer Status.
3. Fill Mnemonic (unique), Short Name, Name 1, Street, Town/Country (e.g. `MANAMA`), Account Officer `101`, Legal ID and Legal Doc Name (`COMMERCIAL.REG`), issue and expiry dates, Birth/Incorp Date, Language `1`.
4. Click the "Commit the deal" icon. Expect `Txn Complete: <id> ... CUSTOMER,CORP I`. The record is now in `$NAU` (INAU).
5. Sign in as AUTHOR1. Menu: Customer > Authorise/Delete Customer, click Authorise on the row, then the "Authorises a deal" icon. Expect `... CUSTOMER,CORP A`.
6. Check with Find Customer (`ENQ CUSTOMER.LIST`) and Customer Position (`ENQ CUSTOMER.POSITION @ID EQ 100100`).

### 2. Corporate Account

Needs an authorised customer (from walkthrough 1, or a seeded one such as `100100`).

1. As INPUTTER1: Accounts > Corporate Account (`ACCOUNT,CORP I F3`). The account number is allocated when the screen opens.
2. Enter the customer id and press Tab: titles default from the customer. Set Currency `BHD`.
3. Commit. Expect `... ACCOUNT,CORP I`. `ACCOUNT,CORP E` lists it as INAU.
4. As AUTHOR1: Accounts > Authorise/Delete Account, authorise as above.

### 3. Wakala Deposit (Islamic company)

1. As INPUTTER1, Tools menu in the banner > Company > `BH0010002` ISLAMIC HEAD OFFICE > Go. Wakala is refused in conventional companies (`APPLICATION NOT ALLOWED IN CONVENTIONAL COMPANY`).
2. Treasury > Wakala Deposit (`MM.MONEY.MARKET,WAKALA I F3`). Id looks like `MM/26337/00001`.
3. Customer `100102`, Tab: the side panel lists that customer's existing deposits.
4. Product Type `CORP.WAKALA`, Tab (derives Category). Currency `BHD`, Tab (derives profit basis; settlement accounts default from the customer).
5. Principal `250,000` (separators are accepted). Maturity Date `3M` (a tenor), Tab: expands to a date. Profit Rate `4.25`.
6. Commit. The override `EXPECTED PROFIT RATE IS NOT GUARANTEED` is listed; click "Accept Overrides". Expect `... MM.MONEY.MARKET,WAKALA I`.
7. As AUTHOR1 (switch to `BH0010002`): Treasury > Authorise/Delete Wakala, authorise. Then `ENQ WAKALA.LIST CUSTOMER.ID EQ 100102` shows the deposit.

Self-authorisation is blocked: the inputter cannot authorise their own record.

### 4. Lending (illustrative)

A corporate term loan in the conventional company (HEAD OFFICE or LONDON): limit, loan, drawdown, schedule.
Every lending screen carries the banner "Illustrative screen — modelled on standard T24 Arrangement
Architecture, not on a Bank ABC walkthrough." It means the flow is a plausible generic design, not a
copy of any bank's real process. Lending is refused in the Islamic company.

Menu: **Lending** (conventional column, after Accounts): Limit, Authorise/Delete Limit, Limit List,
New Loan, Disburse Loan, Authorise/Delete Loan Activity, Loans by Customer, Loan Schedule.

1. INPUTTER1: Lending > Limit, id `100106.0010000.01` (USD 1,000,000, expiry after the loan matures). AUTHOR1 authorises it.
2. INPUTTER1: Lending > New Loan for customer `100106`, USD 500,000, `24M`, rate 7.00, that limit. Accept Overrides if any. AUTHOR1 authorises the activity.
3. INPUTTER1: Lending > Disburse Loan for the new arrangement, 200,000; AUTHOR1 authorises.
4. Lending > Loans by Customer, then the Schedule drill-down: 24 monthly rows.

Seed loans to try: `AA26335A0001` (customer 100100, USD 2,000,000, undrawn: disburse 2,000,000.01 to see
`AMOUNT EXCEEDS UNDRAWN COMMITMENT`); customer 100104's limit is expired (`LIMIT EXPIRED`); a 3,500,000 loan
on 100100 exceeds its limit and needs SUPER1 to authorise.

What is simplified (no accrual, repayment or closure after disbursement; pending loans do not reserve limit;
the schedule assumes the full amount is drawn on the effective date; the last Constant instalment differs):
see [the user guide, Part 5](docs/guide/README.md#what-is-simplified).

Automated in `test/e2e/lending.spec.js`: `npx playwright test test/e2e/lending.spec.js`.

### 5. Murabaha (illustrative)

Islamic asset finance in the Islamic company: asset request, asset purchase (the bank takes possession), then the
sale to the customer at cost plus profit, payable in instalments. Every screen carries the banner "Illustrative
screen — modelled on standard T24 Islamic finance (Murabaha) conventions, not on a Bank ABC walkthrough." Murabaha
is refused in the conventional company. Menu: **Islamic > Murabaha**.

1. INPUTTER1 in `BH0010002`: Murabaha > Asset Request for customer `100102`, `MURABAHA.SME`, `EQUIPMENT`, 3 x 12,000 BHD, supplier `V1001`, tenor 12, promise signed `Y` (Asset Value 36,000). AUTHOR1 authorises from Authorise/Delete Asset Request.
2. Murabaha > Asset Purchase on `AR/26337/00001`: additional costs 400 (cost price 36,400), down payment 6,400, possession confirmed `Y`. AUTHOR1 authorises.
3. Murabaha > Murabaha Sale on `AP/26337/00001`: `FLAT` 5.00 (profit 1,500, sale price 31,500, instalment 2,625), charity undertaking `Y`. AUTHOR1 authorises; finance `AA2633700001` is created.
4. `ENQ MURABAHA.LIST CUSTOMER EQ 100102` and the Schedule drill-down: 12 monthly rows from 03 JAN 2027; `ENQ MURABAHA.PIPELINE CUSTOMER EQ 100102` shows the request as `FINANCED`.

Negatives to try (seed ids): asset type `GOLD.BULLION`; customer `100105` with supplier `V1005`; a purchase on the unauthorised
request `AR/26336/00001`; a sale on the already financed `AP/26322/00001`. What is simplified and the full walkthrough:
[the user guide, Part 6](docs/guide/README.md#part-6-murabaha-illustrative).

Automated in `test/e2e/murabaha.spec.js`: `npx playwright test test/e2e/murabaha.spec.js`.

### 6. Release R27

Open <http://localhost:9089/r27/servlet/BrowserServlet> (same users). What changed: Corporate Customer
has "Customer Short Name" and a Regulatory tab with Nationality and a mandatory Tax Residence
(`TAX RESIDENCE INPUT MISSING`); the CORP.WAKALA minimum is 25,000; a Wakala deposit above 5,000,000
raises `DEPOSIT EXCEEDS 5,000,000 — TREASURY APPROVAL`, which only SUPER1 can authorise; the Murabaha
Asset Request needs a Sharia Approval Ref; the toolbar's Validate icon is named "Validate".
Walkthrough with screenshots: [the user guide, Part 7](docs/guide/README.md#part-7-release-r27).
Automated in `test/e2e/r27.spec.js`.

The presenter's runbook for the whole AI Lens demo (start, switch faults, what to feed, the scenes,
the release-impact run) is [`docs/superpowers/demo-runbook.md`](docs/superpowers/demo-runbook.md). It is
not fed to the AI Lens.

### Coming next

OFS API.

## Admin endpoints

The admin endpoints are disabled unless `ADMIN_TOKEN` is set: with it unset or empty,
`POST /<release>/admin/reset`, `POST /<release>/admin/date` and `GET`/`POST /<release>/admin/faults`
answer 403 `ADMIN DISABLED`. `<release>` is `r25` or `r27`; each release has its own data and its own
fault switch.
Set your own token through the environment when starting the server (`ADMIN_TOKEN=... npm start`);
there is no built-in value. The endpoints then require the header
`X-Admin-Token: <value of ADMIN_TOKEN>`; a missing or wrong header gets 403 `ADMIN TOKEN REQUIRED`.
`npm run reset` re-seeds directly and does not need the token.

```
curl -X POST -H "X-Admin-Token: $ADMIN_TOKEN" http://localhost:9089/r25/admin/reset
curl -X POST -H "X-Admin-Token: $ADMIN_TOKEN" -H 'Content-Type: application/json' \
     -d '{"date":"20261204"}' http://localhost:9089/r25/admin/date
curl -H "X-Admin-Token: $ADMIN_TOKEN" http://localhost:9089/r27/admin/faults
curl -X POST -H "X-Admin-Token: $ADMIN_TOKEN" -H 'Content-Type: application/json' \
     -d '{"faults":"F1,F3"}' http://localhost:9089/r27/admin/faults
```

- `reset` re-seeds the release's data (business date back to 03 DEC 2026) and clears that release's record locks (`{"ok":true}`). It does not change which faults are on.
- `date` sets the business date; accepts `YYYYMMDD`, `DD MMM YYYY` or `YYYY-MM-DD`, else 400 `INVALID DATE`. It moves the business date only, not the simulated host date: setting it to `20261201` is how F2 is made visible.
- `GET faults` answers `{"ok":true,"faults":[active ids],"known":[ids this release has]}`.
- `POST faults` takes `{"faults":"all"}`, `{"faults":"none"}` or a list such as `{"faults":"F1,F3"}` and answers `{"ok":true,"faults":[active ids]}`; an unknown id gets 400 `UNKNOWN FAULT <id>`, and a body with no `faults` key (for example JSON sent without `Content-Type: application/json`) gets 400 `FAULTS REQUIRED`. The switch is runtime state (a restart goes back to `FAULTS`) and nothing on a page shows it.

## AI Lens

The AI Lens reads a limited set of folders. Everything it reads must describe intended behaviour
only: no requirement-ID leakage outside the specification, no mention of the planted defects, no passwords.

What to feed depends on the run:

| Folder | R25 run | R27 upgrade run | What it holds |
| --- | --- | --- | --- |
| `docs/generated/r25/` | Yes | Yes (the release being upgraded from) | Generated functional specification, screen guides, process guides, code tables, `all.html`, `all.pdf` |
| `docs/generated/r27/` | No | Yes | The same for R27, plus `whats-new-r27.md` (the R25 → R27 change list) |
| `docs/guide/` | Yes | Yes | Hand-written user guide and walkthroughs (Part 7 is R27) |
| `docs/test-cases/` | Yes | Yes | Demo test cases |

Never fed, in any run:

| Folder or file | What it holds |
| --- | --- |
| `definitions/` (including `definitions/*/faults.yaml`) | Screen definitions and the fault list |
| `requirements/` | Requirement sources (YAML) the generator reads |
| `docs-src/` | Process step files and the code-table list |
| `docs/superpowers/` | Specs, plans, the answer keys (`answer-keys/<release>/traceability.md`, `traceability.csv`, `planted.yaml`, `answer-keys/r27/faults-answer-key.md`) and the presenter's runbook |
| `test/legacy/README.md` | Which legacy tests break on R27 and why |
| `seed/` | Seed data, including the users' passwords |
| `README.md` (this file) | Names the planted faults and how to switch them |

Edit the sources, then run `npm run docs` and commit the result; `npm test` fails if the committed
output is stale.

## Planted faults

Six deliberate defects (F1 to F6) exist so testing agents have something to find. F1, F2, F3, F4 and
F6 exist in both releases; **F5 exists in R27 only** (an F5 in `FAULTS` is ignored for R25, and
`POST /r25/admin/faults` with F5 answers 400 `UNKNOWN FAULT F5`). They are
**on with `npm start`** (`FAULTS=all`) and off in every test run and in `FAULTS=none npm start`.
Switch them at start-up with `FAULTS` (`all`, `none`, `F1,F3`) or at run time per release with
`POST /<release>/admin/faults` (see [Admin endpoints](#admin-endpoints)). The fed documentation
(see [AI Lens](#ai-lens)) describes the intended behaviour, so each defect is a departure from the
documented requirements.

| Fault | Releases | Area |
|---|---|---|
| F1 | R25, R27 | Wakala minimum principal |
| F2 | R25, R27 | Wakala start date (shows once the business date is moved with `/admin/date`) |
| F3 | R25, R27 | Wakala authorisation (needs `DEALER1`) |
| F4 | R25, R27 | Wakala expected profit (USD) |
| F5 | R27 | Wakala holiday maturity |
| F6 | R25, R27 | Customer mnemonic uniqueness |

The step-by-step answer key (expected vs actual for each fault) is
[`docs/superpowers/answer-keys/r27/faults-answer-key.md`](docs/superpowers/answer-keys/r27/faults-answer-key.md);
the planted requirement problems (PRQ-1 to PRQ-7) and traceability are in
`docs/superpowers/answer-keys/r25/` and `docs/superpowers/answer-keys/r27/`.

## Known assumptions

Behaviours that need confirmation against a real T24 environment (spec section 8). Meridian Core guesses:

- Profit Rate types `1`/`3`/`9` and Pledge Status `Cc`/`P`/`U` are shown as in T24, but their meanings are placeholders.
- Application names beyond Customer, Account and `MM.MONEY.MARKET` (for example the Murabaha applications) are not confirmed for R19 or later releases.
- Sector and Industry codes are invented, not the bank's actual corporate codes.
- The release labels `R25`/`R27` are placeholders.
- It imitates the classic Browser UI, not Transact Explorer; which one the target testers use is unconfirmed.
- Hosting is out of scope: it runs on localhost until it is known where the agents will run.
