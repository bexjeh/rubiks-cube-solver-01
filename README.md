# Rubik's Cube solver — 29 November 2026

[![make.fun · rubiks-cube-solver-01-run-20261129](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/bexjeh/rubiks-cube-solver-01/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129/leaderboard?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/bexjeh/rubiks-cube-solver-01/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129?utm_source=github&utm_medium=readme&utm_campaign=rubiks-cube-solver-01-run-20261129)

An entry for the [make.fun](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)
bounty **rubiks-cube-solver-01-run-20261129**: one program that solves 10
scrambled 3×3×3 cubes in a single run.

## Method

Herbert Kociemba's two-phase algorithm, implemented from scratch in
`main.ts` (no copied solver code, no lookup of practice answers — every
solution is searched live):

- **Coordinates:** corner twist (3⁷), edge flip (2¹¹), UD-slice edges
  (C(12,4)·4!), partial corner/edge permutations (C(8,6)·6!, C(12,6)·6!),
  corner parity. Pruning tables are built once at startup by BFS.
- **Search:** phase-1 depth outward (a minimal phase-1 path is ≤ 12 moves,
  but a longer phase-1 prefix can still give a shorter total — e.g. the
  practice i004 15-move solution only reaches G1 at depth 13), phase 2
  inside ⟨U, D, R², F², L², B²⟩, best-first move ordering, iterative
  improvement until the node budget is spent. The pruning-table value of a
  successor is computed once by its parent and passed down, and successors
  that cannot reach G1 in the remaining depth are never recursed into — so
  the node budget is spent on productive search only.
- **Orientation pattern database:** besides the (slice, twist) and (slice,
  flip) pruning tables, a third table stores the minimum phase-1 moves to
  orient all corners and edges jointly, ignoring the slice (2,048 × 2,187
  entries, built once by BFS, max depth 9). The phase-1 heuristic is the max
  of the three tables. The joint table is what the slice tables miss: when
  both orientations are bad at once, only the joint distance prunes — it is
  what lets the search reach phase-1 depth 13 on the hard cubes. (The two
  marginal tables alone — flip-only, twist-only — add nothing: each is
  dominated by its slice table, verified by measurement.) The joint lookup is
  skipped for a successor the slice tables already prune, so it costs almost
  no time.
- **Orientations:** the same search runs on six views of the cube — the UD,
  FB and RL axes (whole-cube rotations), each in normal and inverse form —
  and the shortest solution wins. A solution for the inverse cube, inverted,
  solves the original.
- **Budget:** a fixed node budget (80M nodes for the set), never the wall
  clock, so two executions write byte-identical outputs. Deterministic. The
  budget is spent in two stages: a small first cap per cube (first solution
  only), then the remainder is distributed by need squared ((best length so
  far minus 15)²), so the worst cubes get the deep search, with each view
  resuming where it stopped. 80M nodes reproduce the 96M-node results on
  every measured set, so the smaller budget is the shipped one (more wall
  headroom for the same answers).

## Results (local, kit scorer)

| Set | Score (of 1,000,000) | Solved | CPU |
| --- | --- | --- | --- |
| Practice (kit) | 758,463 | 10/10 | ~35 s |
| Fresh set 1 (kit generator, new seed) | 750,308 | 10/10 | ~35 s |
| Fresh set 2 | 742,466 | 10/10 | ~35 s |
| Fresh set 3 | 764,304 | 10/10 | ~35 s |
| Validation set 4 (new seed, never tuned on) | 706,911 | 10/10 | ~35 s |
| Validation set 5 | 726,057 | 10/10 | ~35 s |
| Validation set 6 | 738,943 | 10/10 | ~35 s |

The previous revision (six views, two-stage budget, no joint orientation
table) scored 727,974 on practice and 743,906 / 704,485 on the tuning /
validation fresh sets; this revision improves practice by 30,489 and both
fresh means (tuning +8,453, validation +19,485), winning or tying every
fresh set measured. The dev ceiling (best possible two-phase score on the
practice set) is 843,270.

House baseline (make.fun two-phase 1.0.0, first solution ≤ 22 moves) scores
564,967 on the practice set. The final ranking runs on a fresh set drawn
after the deadline; this entry carries no practice answers, so its fresh-set
scores above are the honest estimate.

## Run it

Node 22+ (erasable TypeScript; plain JavaScript runs as-is). The program
reads `/input/<id>/cube.txt` and writes `/output/<id>/solution.txt`:

```sh
mkdir -p out && MAKEFUN_INPUT_DIR=practice/input MAKEFUN_OUTPUT_DIR=out node main.ts
```

Output folders are created `0755` and files `0644` from the moment they are
made. One run over the whole set takes about 35 seconds of CPU on one core
(wall is similar on an unloaded machine; the 60 s grader wall is respected
with ~25 s of headroom).

## License

MIT — see [LICENSE](LICENSE).
