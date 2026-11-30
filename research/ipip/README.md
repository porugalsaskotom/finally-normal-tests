# IPIP research data package

This package contains CSV exports of two uploaded IPIP 2018 tables, a corrected item-ID reconciliation, and the original uploaded source files.

## Files

- `IPIP2539items.csv` - full 2,539-row item catalogue (`item`, `itnum`, `instlet`)
- `ScalesFor967items.csv` - full 967-row scale-assignment table, retaining all 31 original columns
- `reconciliation.csv` - row-by-row comparison of the assignment table against the item catalogue
- `original_sources/` - the two original XLS workbooks and their two DOCX explanatory documents

CSV files are UTF-8, comma-delimited, with headers. Text and IDs are retained from the source workbooks; no question wording has been silently edited.

## Reconciliation result

| Status | Rows |
|---|---:|
| Matching ID and identical text | 886 |
| Matching ID but different text | 18 |
| Assignment-table ID absent from catalogue | 63 |
| Total assignment-table rows | 967 |

The 63 unmatched IDs are distributed as follows: H: 62, X: 1. Their absence from this catalogue is a fact about these two files; the supplied explanatory documents do not establish the reason.

The 18 text differences are retained in both source columns in `reconciliation.csv`. Do not choose one wording as canonical without further provenance.

## Interpretation limits

The assignment-table documentation says the table identifies which instrument scale each item was used for and whether it was reversed (`-`) for that scale. It does not provide complete response coding, scoring formulas, missing-response rules, norms, or normalization instructions. Those must be researched separately for each instrument.

The administration document associates item-ID prefixes with dates/instrument labels. It does not explain why 63 assignment IDs are absent from the 2,539-item catalogue.

## Source provenance

Dataset: IPIP 2018, Harvard Dataverse, DOI: https://doi.org/10.7910/DVN/UF52WY
Version date: 2018-08-08
Dataset licence: CC0 1.0 Universal Public Domain Dedication

CSV SHA-256:
- `IPIP2539items.csv`: `d7b5078abc781c468eb04fc61bae98c9a98234d58ef2bc3404131d9b9992ef2a`
- `ScalesFor967items.csv`: `0b04cf6c6e3d3e32d9330526b62a210cbf4e78806fd1ce6ad7e17c2bef62d572`
- `reconciliation.csv`: `1cf2ace2c73f81e4c883eb11e12d2000f02461b0838086a290ebb548e222801f`
