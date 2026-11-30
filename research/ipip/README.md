# IPIP research data package

> Для обзора разных систем оценки личности (включая BFI-2-S, который не относится к IPIP) см. [общий справочник методик](../personality_assessment_systems.md).

This folder stores source data and concise research notes for the project's test-development work. It is not loaded by the website or by the test runtime.

## Files

- `IPIP2539items.csv` - full 2,539-row item catalogue (`item`, `itnum`, `instlet`)
- `ScalesFor967items.csv` - full 967-row scale-assignment table, retaining all 31 original columns
- `reconciliation.csv` - row-by-row comparison of the assignment table against the item catalogue
- `original_sources/` - the two original XLS workbooks and their two DOCX explanatory documents
- `inventory.json` - machine-readable inventory and reconciliation details
- `source_document_notes.md` - notes transcribed from the supplied explanatory documents
- `USAGE_NOTES.md` - current project-level conclusions, candidate methods, and research limits

CSV files are UTF-8, comma-delimited, with headers. Text and IDs are retained from the source workbooks; no question wording has been silently edited.

## Reconciliation result

The correct comparison uses the first identifier in each catalogue `itnum` cell. Some `itnum` cells contain comma-separated identifiers; later values are reused across catalogue rows and must not be treated as globally unique item IDs.

| Status | Rows |
|---|---:|
| Matching ID and identical text | 948 |
| Matching ID but different text | 18 |
| Assignment-table ID absent from catalogue | 1 |
| Total assignment-table rows | 967 |

The one remaining unmatched ID is `X261` ("Enjoy the beauty of nature."). The supplied explanatory documents do not establish why it is absent from the 2,539-item catalogue.

The 18 text differences are retained in both source columns in `reconciliation.csv`. Do not choose one wording as canonical without further provenance.

## Interpretation limits

The assignment-table documentation says the table identifies which instrument scale each item was used for and whether it was reversed (`-`) for that scale. It does not provide complete response coding, scoring formulas, missing-response rules, norms, or normalization instructions. Those must be researched separately for each instrument.

The administration document associates item-ID prefixes with dates/instrument labels. Codes are retained as given and are not expanded unless a reliable source is found.

## Source provenance

Dataset: IPIP 2018, Harvard Dataverse, DOI: https://doi.org/10.7910/DVN/UF52WY  
Version date: 2018-08-08  
Dataset licence: CC0 1.0 Universal Public Domain Dedication

CSV SHA-256:
- `IPIP2539items.csv`: `d7b5078abc781c468eb04fc61bae98c9a98234d58ef2bc3404131d9b9992ef2a`
- `ScalesFor967items.csv`: `0b04cf6c6e3d3e32d9330526b62a210cbf4e78806fd1ce6ad7e17c2bef62d572`
- `reconciliation.csv`: `1cf2ace2c73f81e4c883eb11e12d2000f02461b0838086a290ebb548e222801f`
