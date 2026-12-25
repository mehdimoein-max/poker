# Security and privacy

[فارسی](SECURITY.fa.md)

## Current design and limitations

- The application uses anonymous Firebase Authentication, not company identities. Shared room codes are not passwords or an access-control replacement. Share invitation links only with intended participants.
- In learning modes, detailed votes (including entered player labels) can remain in `votingRecordsV5`. Comparisons are stored separately in `teamComparisonsV5`. The host can delete the finished room from `activeRoomsV5`, but this does not delete educational records.
- Team mode uses room-scoped records; the host must finish the game and explicitly clean up after saving the exports. Closing a tab or ending a round does not delete the room. Automatic expiration is not implemented.
- Do not enter real personal identifiers, confidential backlog data or client information. JSON exports include detailed votes and participant labels.
- Client Firebase web configuration is not a server secret. Do not publish admin credentials, service-account files or private API tokens. Protect data with verified database rules, membership/role checks and usage restrictions.
- Current rule review found defaults deny root access and hide other players’ votes until reveal, but the room invitation allows self-joining and room metadata is readable to authenticated users who know the code. Team-mode task text may be in room metadata, and the member-write rule does not restrict joining to the lobby. Language is only a display preference, not authorization. Stronger team access and data-retention controls need a design decision.
- No claim is made that checked-in rules match deployed rules. Test with the Firebase Emulator Suite and a staging project before publishing rules changes; keep all historical namespaces unless a tested migration is approved.

## How to report a security concern

Contact the project maintainer privately through an established PMPiran contact channel. Avoid posting sensitive reproduction details, credentials or real participant information in public issues. Include the impacted version, observed behavior and a minimal redacted reproduction.

## Before production use

1. Review Firebase rules with emulator-backed positive and negative tests (participant/host/PO role, secret vote, reveal, cross-room access, cleanup).
2. Introduce a consent and retention policy, automatic expiry and authorized deletion for abandoned rooms.
3. Decide whether anonymous invite-based joining is acceptable; if not, implement explicit room membership approval and stronger authentication.
4. Audit external dependencies and pin/vendor them where feasible; retain secure transport.
5. Apply approved changes to staging, verify exports and active-room compatibility, then obtain release approval.


## Confirmed in emulator

The local official rules emulator confirmed hidden-vote protections and owner/PO authorization, but also confirmed known-code metadata access, self-joining after completion, historical revealed votes accessible to late members, and Team task text accessible in metadata. Abandoned-lobby cleanup/expiry is not available. These are release gates, not fixed vulnerabilities in this branch. See the [actual rule-test evidence and decision checklist](docs/QA-RESULTS.md).
