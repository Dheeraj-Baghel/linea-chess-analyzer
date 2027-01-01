# Third-party assets

## Stockfish.js 19.0.1 - lite, single-threaded

At the user's request, the former 18 runtime was replaced by the unmodified
official [19.0.1 release](https://github.com/nmrugg/stockfish.js/releases/tag/v19.0.1)
lite-single JS/WASM pair. Byte lengths and SHA-256 digests match GitHub's release
metadata. Native UCI identifies `Stockfish 19 Lite WASM`, with Threads min/max 1.
It runs as a separate local worker and requires no cross-origin isolation headers.

- JavaScript: [stockfish-19-lite-single.js](public/engine/stockfish-19-lite-single.js)
- Binary: [stockfish-19-lite-single.wasm](public/engine/stockfish-19-lite-single.wasm)
- License: [GPLv3](public/engine/LICENSE.txt)
- [Attribution, hashes and source links](public/engine/NOTICE.md)
- [Pinned upstream source](https://github.com/nmrugg/stockfish.js/tree/0d5dd7944f88c817c07a26bc4fb1905d5f9c46d6)
- [Source archive checksum](artifacts/testing/stockfish19/source-archive-manifest.json)
- [Build documentation](https://github.com/nmrugg/stockfish.js/blob/v19.0.1/README.md#how-do-i-compile-the-engine)
- Upstream chess engine: https://github.com/official-stockfish/Stockfish

Copyright 2026 Chess.com, LLC and the Stockfish contributors. Original notices
are retained. Lite network: Chris Bao (sscg13), `nn-61e7af4bb97d`. Preserve the
GPLv3 license and satisfy corresponding-source requirements when conveying the
engine; the source link alone is not asserted to settle all obligations. The worker is served in production. Confirm the complete corresponding source is available to users alongside it.
The old 18 pair is retained only in rollback evidence, not in served assets.

## CC0 opening dataset

The local opening index derives from
[lichess-org/chess-openings](https://github.com/lichess-org/chess-openings) at
commit `a6189a30dc273ccb21fc2536a9a2fefd5592a67a`. Its upstream README dedicates
copyright in the collection to CC0. All 3,865 source PGNs validate with the
existing chess.js dependency. Original TSVs, the copyright declaration, hashes
and deterministic generation instructions are retained in the
[vendor notice](vendor/chess-openings/NOTICE.md). Opening data is not proprietary
review scoring. Public provider games are fetched only on explicit user action.

## Accuracy reference adaptation

The [move accuracy formula](src/review/grading/scoreConfig.js) adapts lila AccuracyPercent.scala at
`ea60d3bc7e9997f8f182d9dc3f3d468a036df20a`, copyright the lila authors,
**AGPL-3.0-or-later**. Pinned scalalib Maths and scalachess evaluation references
have their MIT notices retained. Exact upstream sources, revisions, SHA-256 and
license texts are in the [accuracy reference notice](vendor/accuracy-reference/NOTICE.md).
The [current model documentation](src/review/README.md#accuracy-and-estimated-rating-phase-5)
describes the fitted game score and Linea-specific changes. Practice and player reports
reuse the same on-device engine and scoring rules; neither adds a provider or dependency.
Production ships the accuracy formula. Review the scope of AGPL and the corresponding-source obligation before further release, or replace the adaptation with an independently designed formula if keeping the app closed source.

## Fonts and npm packages

DM Sans is loaded from Google Fonts under the [SIL Open Font License](https://github.com/google/fonts/blob/main/ofl/dmsans/OFL.txt).
System fonts serve as fallbacks.

Installed direct dependencies use MIT (React, React DOM, React Three Fiber,
Three.js, html-to-image, Vite and its React plugin), BSD-2-Clause (chess.js),
ISC (Lucide React), Apache-2.0 (ECharts), and the
[GSAP Standard License](https://gsap.com/standard-license/). Keep applicable
copyright, license and notice files with distributed bundles. Verify
transitive dependencies separately when generating the production notices.

## Homepage Staunton pieces

Poly Haven "Chess Set" by Riley Queen, CC0 1.0 - https://polyhaven.com/a/chess_set.
Pieces only (board node removed); see [public/models/staunton/NOTICE.md](public/models/staunton/NOTICE.md).

## Board pieces (current)

Cburnett SVG set by Colin M.L. Burnett (Wikimedia Commons), used under its BSD option
(also GFDL/GPL). See [notice](public/pieces/cburnett/NOTICE.txt). Include the full upstream BSD terms with the distributed set.

## Move sounds and review artwork

Linea uses the Chess.com move, capture and check clips already served in
production. No redistribution license has been verified for these clips.
Linea uses original move badges. The forced-move badge was already drawn for Linea. Import cards and game
history use the user-supplied Chess.com pawn and Lichess knight logos.
Permission to use the logos has not been verified. Player profile
pictures may still be loaded from the published provider API.

Check the provenance of the coach and detective illustrations. The applicable
terms for Chess.com game imports are documented in its
[PubAPI guidance](https://support.chess.com/en/articles/9650547-what-is-the-pubapi-and-how-do-i-use-it).
Linea states its independence in the import dialog. Chess.com identifies the
name “Game Review” as a brand/IP concern in that same guidance.
