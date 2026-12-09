# Project Brief — Somali Virtual Address (SVA) R&D

**Owner:** Joseph · **Phase:** 3 (Documentation) · **Date:** 2026-12-09

## What this project is
SVA gives every ~2 × 1.3 m patch of Earth a short code that people can read, write and say aloud, prefixed with the Somali region and district it sits in:

```
BN-HOD-JMBJ WPMF LJ
│  │   └─ geographical code (from latitude/longitude only)
│  └─ district (from boundary data)
└─ region (from boundary data)
```

This repository is a **research environment**, not the production SVA platform. It exists to design, prove and visualize the algorithm.

## The most important deliverable
A mathematically correct, independently implementable encoder/decoder with ~3 × 3 m precision or better. Everything else — the map, the four mapping libraries, the dashboards — is a tool for understanding and validating that algorithm.

## Goals
1. Define the SVA algorithm precisely enough that anyone can reimplement it from `SVA_ALGORITHM_SPECIFICATION.md`.
2. Prove its precision with calculation and automated tests, not assumptions.
3. Attach region/district prefixes from real OCHA boundary data, never invented ones.
4. Visualize the grid and boundaries on four map libraries, and compare them fairly.

## Non-goals (for now)
- User accounts, saved addresses, delivery integrations.
- Short codes relative to a reference point (deferred to SVA v0.2).
- A server-side spatial database (PostGIS is noted as a later option).

## Key decisions so far
See `DECISIONS.md`. Summary: whole-world grid · nested rectangular · 28-symbol alphabet, no vowels · 10 characters default (2.04 × 1.33 m) · prefix from cell center · code only outside Somalia · no contested-area marking · no check character in v0.1.

## Phase status
| Phase | Status |
|---|---|
| 1 Discovery | ✅ Done |
| 2 Algorithm design | ✅ Done (spec v0.1, tested in a reference sketch) |
| 3 Documentation | ✅ This set — awaiting review |
| 4 Interface design (Claude Design) | Next |
| 5 Algorithm implementation (TypeScript) | Pending |
| 6 Map integration | Pending |
| 7 Testing & evaluation | Pending |
