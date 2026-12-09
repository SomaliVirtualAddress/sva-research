# SVA Alphabet

## Final alphabet (28 symbols)
```
2 3 4 5 6 7 8 9 B C D F G H J K L M N P Q R S T V W X Y
0 1 2 3 4 5 6 7 8 9 …                                27   ← value
```

## Why 28
The alphabet size sets how much area each character can describe. With 10 characters:

| Size | Cell at 10 chars | Verdict |
|---|---|---|
| 20 | 6.3 × 12.5 m | Too coarse — needs 11 chars |
| 24 | 2.5 × 5.0 m | Width misses the target |
| **28** | **2.04 × 1.33 m** (with 4×7 grid characters) | Meets target with margin |
| 32 | 0.6 × 1.2 m | Only possible by adding vowels or 0/1 |

28 is also friendly to the grid: 28 = 4 × 7, which makes the near-square grid characters possible.

## What was removed and why
| Removed | Reason |
|---|---|
| `0`, `1` | Confused with O, I, L |
| `A E I O U` | No vowels → codes cannot spell Somali or English words (incl. offensive ones) |
| `Z` | Looks like `2`; also not a native Somali letter |

## Options considered (Phase 1)
| Option | Symbols | Pros | Cons |
|---|---|---|---|
| A — 20 | 2–9 + C D F G H J K M Q R W X | Clearest; native Somali consonants only | 11 chars needed |
| B — 24 | A + N T Y B | No vowels | 10 chars → 5 m wide |
| **C — 28 (chosen)** | 2–9 + B C D F G H J K L M N P Q R S T V W X Y | Sub-3 m in 10 chars, no vowels | S/5, B/8 handwriting risk |
| D — 32 | Crockford-style incl. vowels | Most compact | Words possible; 0/O, 1/I/L |

## Speaking codes
Somali readers say consonants with an automatic vowel (X → "xa", C → "ca"). That is fine: each symbol keeps one name.
**Digraph risk:** `S H`, `D H`, `K H` side by side could be heard as the Somali sounds *sh*, *dh*, *kh*. Mitigations: display in groups (`JMBJ WPMF LJ`), and when reading aloud, pause between letters. Not banned in v0.1 (banning would cost precision and complicate the math).

## Handwriting
`S`/`5` and `B`/`8` are the residual risks. Decoders do **not** auto-correct them (that would hide genuine errors); the UI should show the decoded cell on a map so a wrong character is visible as a wrong place.

## Rules for implementers
- Output uppercase. Accept lowercase.
- Ignore spaces, `-` and `.` inside a geographical code.
- Any other character → invalid code.
