# 15. The license is the AGPL-3.0

Status: accepted
Date: 2026-12-23

## Context

Riffada wants to be a free alternative to paid apps that teach guitar. Without a license nobody could reuse the code. The choice was between the MIT, which lets anyone put the code in a closed product, and the AGPL-3.0, which does not. Riffada is used over the network, and the ordinary GPL asks for nothing from someone who only runs a changed copy on a server.

## Decision

Everything in the repository is under the AGPL-3.0, version 3 only (`AGPL-3.0-only`), except what says otherwise: the fonts (SIL Open Font License 1.1) and the test recordings (CC BY 4.0).

The app links to its source on the Vest page, next to the version, and the landing page links to it too. Section 13 of the license asks this of anyone who runs a changed version.

## Consequences

- A changed copy that people use over the network has to offer its source.
- Some companies do not touch AGPL code, so they will not contribute.
- Contributors keep their copyright. Changing the license later takes the agreement of everyone who wrote part of the code.
- A new dependency has to have a license that is compatible with the AGPL-3.0. The ones the app ships today are MIT and OFL.
