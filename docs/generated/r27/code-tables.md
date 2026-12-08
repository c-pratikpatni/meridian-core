# Code tables

## Sectors

| ID | Description | Short Name | Default Industry | Default Target | Default Nationality | Default Residence | Default Customer Status |
| --- | --- | --- | --- | --- | --- | --- | --- |
| 1001 | Corporate | CORPORATE | 1301 | 1 | BH | BH | 1 |
| 1002 | Government/GRE | GOVT/GRE | 1401 | 3 | BH | BH | 1 |
| 1003 | Financial Institution | FIN.INST | 1402 | 4 | BH | BH | 1 |
| 1004 | SME | SME | 1301 | 2 | BH | BH | 2 |

## Industries

| ID | Description | Prohibited |
| --- | --- | --- |
| 1101 | Oil and Gas Services | N |
| 1102 | Petrochemicals | N |
| 1103 | Aluminium and Metals | N |
| 1201 | Construction and Contracting | N |
| 1202 | Real Estate Development | N |
| 1301 | Commodity Trading | N |
| 1302 | Food Import and Distribution | N |
| 1401 | Government and Public Sector | N |
| 1402 | Islamic Banking and Finance | N |
| 1403 | Power and Water Utilities | N |
| 1404 | Logistics and Transport | N |
| 1405 | Healthcare | N |
| 1501 | Alcoholic Beverages | Y |
| 1502 | Tobacco | Y |
| 1503 | Gambling | Y |
| 1504 | Pork Products | Y |
| 1505 | Adult Entertainment | Y |
| 1506 | Weapons | Y |
| 1507 | Conventional Finance | Y |

## Currencies

| ID | Description | Decimals | Day Basis |
| --- | --- | --- | --- |
| AED | UAE Dirham | 2 | 365 |
| BHD | Bahraini Dinar | 3 | 365 |
| EUR | Euro | 2 | 360 |
| GBP | Pound Sterling | 2 | 365 |
| KWD | Kuwaiti Dinar | 3 | 365 |
| SAR | Saudi Riyal | 2 | 365 |
| USD | US Dollar | 2 | 360 |

## Wakala products

| ID | Description | Category | Min Amount | Max Tenor Months | Currencies | Rate Min | Rate Max |
| --- | --- | --- | --- | --- | --- | --- | --- |
| CORP.WAKALA | Corporate Wakala | 21026 | 25000 | 60 | BHD, USD, AED, SAR | 2.00 | 6.00 |
| FI.WAKALA | Interbank Wakala | 21028 | 1000000 | 12 | USD, BHD | 3.00 | 6.50 |
| GOLD.MARGIN | Gold Margin Wakala | 21027 | 50000 | 24 | USD | 1.00 | 4.00 |

## Lending products

| ID | Description | Category | Min Amount | Max Term Months | Currencies | Rate Min | Rate Max | Payment Types |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| BRIDGE.LOAN | Corporate Bridge Loan | 21055 | 50000 | 12 | BHD, USD | 4.00 | 14.00 | BULLET |
| CORPORATE.TERM.LOAN | Corporate Term Loan | 21050 | 100000 | 120 | BHD, USD, EUR, GBP | 3.00 | 12.00 | CONSTANT, LINEAR |

## Holidays

| ID | Description |
| --- | --- |
| 20261216 | National Day |
| 20261217 | National Day |
| 20270101 | New Year's Day |
| 20270310 | Eid al-Fitr (approximate) |
| 20270311 | Eid al-Fitr (approximate) |
| 20270501 | Labour Day |
| 20270516 | Arafat Day (approximate) |
| 20270517 | Eid al-Adha (approximate) |
| 20270518 | Eid al-Adha (approximate) |
| 20270606 | Islamic New Year (approximate) |
| 20270615 | Ashura (approximate) |

## Asset types (Sharia permissible: N means a request for it is refused)

| ID | Description | Sharia Permissible |
| --- | --- | --- |
| ALCOHOL | Alcoholic Beverages | N |
| BUILDING.MATERIALS | Building Materials | Y |
| EQUIPMENT | Industrial Equipment | Y |
| GOLD.BULLION | Gold Bullion | N |
| LME.ALUMINIUM | LME Aluminium | Y |
| LME.COPPER | LME Copper | Y |
| PORK | Pork Products | N |
| RAW.MATERIALS | Raw Materials | Y |
| TOBACCO | Tobacco Products | N |
| VEHICLES | Commercial Vehicles | Y |

## Murabaha suppliers

| ID | Name | Country | Customer | Payment Account |
| --- | --- | --- | --- | --- |
| V1001 | Gulf Industrial Equipment Co | BH |  | GMB-VND-1001-0001 |
| V1002 | Arabian Motors Trading | SA |  | GMB-VND-1002-0001 |
| V1003 | Bahrain Building Materials | BH |  | GMB-VND-1003-0001 |
| V1004 | Thames Metals Brokerage | GB |  | GMB-VND-1004-0001 |
| V1005 | Gulf Commodities Trading House | BH | 100105 | GMB-VND-1005-0001 |

## Murabaha products

| ID | Description | Category | Min Amount | Max Tenor Months | Currencies | Rate Min | Rate Max |
| --- | --- | --- | --- | --- | --- | --- | --- |
| COMMODITY.MURABAHA | Commodity Murabaha | 21062 | 250000 | 36 | USD | 2.50 | 6.00 |
| MURABAHA.CORP | Corporate Murabaha | 21061 | 100000 | 84 | BHD, USD, SAR, AED | 3.00 | 8.00 |
| MURABAHA.SME | SME Murabaha | 21060 | 10000 | 60 | BHD, USD | 4.00 | 9.00 |
