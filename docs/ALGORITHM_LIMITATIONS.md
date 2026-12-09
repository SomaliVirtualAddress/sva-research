# Algorithm Limitations

| # | Limitation | Impact | Mitigation |
|---|---|---|---|
| L1 | **Cells are not equal in metres.** Width shrinks with cos(latitude) | Negligible in Somalia (≤ 2.2%); large near poles | Documented; cells only get smaller, never larger |
| L2 | **Spherical size estimates** | Displayed metres may differ ≤ ~0.5% from WGS84 geodesic | Positions unaffected; use geodesic maths in the UI if needed |
| L3 | **Neighbouring cells can have very different codes** across a "big" line (e.g. either side of the equator codes start `H…` and `J…`) | Similar-looking codes ≠ nearby, and vice versa | Always show the decoded cell on a map; same as Plus Codes / Geohash |
| L4 | **No error detection** (no check character) | A single typo gives a valid but wrong place | Map preview of decoded cell; check character possible in v0.2 |
| L5 | **Handwriting confusion** S/5, B/8 | Wrong cell | Grouped display; preview |
| L6 | **Digraph blending** when reading S-H, D-H, K-H aloud | Mishearing | Grouped display; read letter by letter |
| L7 | **Admin prefix depends on data**, not geometry. A boundary update can change the prefix of a cell | Printed addresses may go stale | Geocode never changes; prefix stored with P-code and data version |
| L8 | **Boundary data accuracy ~1.1 m** (5-decimal rounding) and 3 invalid geometries | Cells within ~1 m of a district line may get the "wrong" district | Center-point rule makes the result deterministic; geometries repaired at build |
| L9 | **Gubadley has no real P-code** in the source | Key is not official | Internal key `SO22-UNSPEC`; replace when HDX publishes one |
| L10 | **Codes are long (10)** vs a Somalia-only grid (8) | More to remember | Optional short codes relative to district — planned v0.2 |
| L11 | **Input quantization 1e-7°** | Points < 1 cm apart may share a quantized value | Far below cell size; irrelevant for addressing |
| L12 | **Pole rows** are slivers in metres of width | None in practice | — |
| L13 | **Not a postal address** | Doesn't name a building, floor or flat | Future: unit suffix |
