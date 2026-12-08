# Murabaha finance

> Illustrative: this process is modelled on standard T24 behaviour and is not taken from the bank's own walkthrough.

How a Murabaha is arranged. The bank buys an asset the customer has asked for and sells it to the customer at cost plus an agreed profit, repaid in instalments. Murabaha is booked in the Islamic company, so the user first switches company. Each of the three steps (asset request, asset purchase, Murabaha sale) is entered by one user and released by a different authoriser, and each can start only from the previous authorised step.

| Step | Role | Menu | Screen | What to do |
| --- | --- | --- | --- | --- |
| 1 | Inputter (maker) |  |  | Tools ▸ change company to ISLAMIC HEAD OFFICE |
| 2 | Inputter (maker) | Islamic ▸ Murabaha ▸ Asset Request | Murabaha Asset Request | Enter the asset request with customer, product, asset type, supplier, currency, quantity, unit price, tenor, the promise to purchase and the Sharia approval reference, then commit the deal. |
| 3 | Authoriser (checker) | Islamic ▸ Murabaha ▸ Authorise/Delete Asset Request | Unauthorised Asset Request | Open the asset request awaiting authorisation, review it and authorise it. |
| 4 | Inputter (maker) | Islamic ▸ Murabaha ▸ Asset Purchase | Murabaha Asset Purchase | Enter the purchase of the asset against the authorised request, with the purchase and possession dates and any down payment, then commit the deal. |
| 5 | Authoriser (checker) | Islamic ▸ Murabaha ▸ Authorise/Delete Asset Purchase | Unauthorised Asset Purchase | Authorise the asset purchase. |
| 6 | Inputter (maker) | Islamic ▸ Murabaha ▸ Murabaha Sale | Murabaha Sale | Enter the sale of the asset to the customer with sale date, first repayment date, tenor, repayment frequency, profit rate and settlement account, confirm the asset is in the bank's possession and commit the deal. |
| 7 | Senior authoriser | Islamic ▸ Murabaha ▸ Authorise/Delete Murabaha Sale | Unauthorised Murabaha Sale | Authorise the sale. When a profit rate outside the product band was accepted as an override, a senior authoriser is needed; otherwise an ordinary authoriser can authorise. Authorising creates the Murabaha finance. |
| 8 | Inputter (maker) | Islamic ▸ Murabaha ▸ Murabaha Finances | Murabaha Finances | List the live Murabaha finances, then use the Schedule action on the new finance to review its instalments. |
| 9 | Inputter (maker) | Islamic ▸ Murabaha ▸ Murabaha Pipeline | Murabaha Pipeline | Review every asset request and the stage it has reached, from request to financed. |
