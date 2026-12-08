# Instructions for AI agents

For all user-facing copy in this project, follow the local `WRITING_RULES.md` file

Treat it as mandatory when writing or editing copy in the interface, bot messages, notifications, questions, results, help text, or other content visible to users

Do not treat these rules as code-style rules or apply them automatically to code, technical identifiers, or developer-only documentation

## character assessment workspace

When a task concerns character assessment, character comparisons, or character profiles for the Adventure Time character test, read `tests/adventure_time_character/character_assessments/README.md` and `tests/adventure_time_character/character_assessments/index.json` first

The aspect files in `tests/adventure_time_character/character_assessments/aspects/` are the working source of truth for expert character scores and rationales. Assess all characters trait-by-trait, one aspect at a time. Do not treat `character_profiles/` as the primary assessment workspace; those files are derived character profiles to be assembled or synchronized from the aspect files after the assessments are agreed

Only write scores approved by the user. Use the documented 0.0-1.0 scale in 0.1 increments as an expression scale, not a percentile or quota. When presenting proposed scores, always use a table with exactly these columns: `Персонаж`, `Оценка`, and `Обоснование`. Sort rows by descending score for readability; this display order is not a ranking requirement and does not require distinct scores. Preserve rationales and keep unassessed values as null. Follow the universal assessment procedure documented in the assessment README

Do not add constructs outside the existing 15 BFI-2-S aspects. Read the assessment README for the full method and workflow

## IPIP research

When a task concerns IPIP, personality inventories, the 2,539-item catalogue, the 967-item scale-assignment table, or their source data, read `research/ipip/README.md` and `research/ipip/inventory.json` before making claims or changes

Treat this inventory as source-derived research documentation, not as a ready-to-use test or a complete scoring key

Preserve original item IDs, source wording, column names, reverse-key markers, and reconciliation statuses. Never silently merge, rewrite, infer missing records, or invent scoring rules
