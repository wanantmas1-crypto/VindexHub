# Decisions

## Senior School KICD seed data (milestone-senior-1)

- The Senior School seed data in `packages/senior/src/seed.ts` is derived from KICD Senior School curriculum designs and Ministry timetabling guidelines, as reported by secondary sources. It was **not** read directly from the official PDFs on https://kicd.ac.ke.
- **All values are editable data and must be verified against the official KICD PDFs at https://kicd.ac.ke before shipping.** This includes pathway/cluster membership, lessons per week, core/elective classification, venue/practical requirements, and week structure.
- Known discrepancy: one secondary source reports "4 compulsory and 6 pathway lessons per week" from the 2024 designs. Guideline text and several design previews indicate 5 lessons per subject with a 40-lesson week. The seed uses 5 lessons per subject; confirm against the official design for each subject.
- Senior School is implemented as `packages/senior` (pure TypeScript, no DOM/network) in the same monorepo so teachers, venues and cross-level clashes can be shared with junior/legacy scheduling in future milestones.
