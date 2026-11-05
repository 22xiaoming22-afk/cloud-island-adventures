# Live island transport

`SKYSPRIG_WORLD_LIVE=1` opts the existing network launcher into the authenticated
same-origin WebSocket gateway. It also requires the existing server-progress and
server-world switches, parent access, rollout approval, and restricted world DB
connection. No migration, new account entitlement or save import is performed.

## Process and persistence boundaries

- The launcher keeps Next on loopback port 3001 (override with
  `SKYSPRIG_NEXT_PORT`) and the island asset server on its existing loopback port.
  The gateway owns the existing public `PORT`. It creates an ephemeral internal
  bridge credential itself; do not configure or expose that credential.
- Upgrade checks exact Origin, verified account/session and access. The browser
  sends bounded intentions, never snapshots, rewards, clocks or another owner.
- One authoritative actor per account advances simulation independently of DB
  round trips. Old local connections are drained before replacement. Cross-process
  writes are fenced by checkpoint CAS; only durable confirmations are saved.
- The gateway emits live sequence/delta updates and separate durable revisions.
  Saves coalesce about once per second. A DB backlog of five seconds pauses
  further simulation. This is not a promise of zero data loss: an abrupt process
  crash may lose actions that were accepted but not durably confirmed.
- Cave rescues retain the existing semantic SQL receipt, so the companion and
  world progress are committed together. Their success UI waits for durability;
  later commands cannot erase the scene before the reward trigger runs.
- Hidden/disconnected clients stop held inputs and unattended combat. Reconnects
  reload authoritative state and do not blindly replay uncertain attack commands.
- SIGTERM drains the gateway before its dependencies; bounded failures do not
  report a successful save. The process deadline is 22 seconds, launcher 25.

## Verification and release

Run `npm run check` and the isolated `server-world-browser-qa.mjs --live` checks
before publishing through `npm run sync`. Browser QA can add `--live-soak`,
`--live-latency`, `--cave-pocket`, and `--webkit`; it uses synthetic PGlite data
and disposable profiles, never player accounts or microphones.

Publishing code while the flag is absent does not activate this transport.
Enable the flag only on the reviewed release. Verify its deployed engine hash,
gateway startup, unauthenticated upgrade rejection, and authenticated test-account
traffic. Do not use a child's save as an integration-test fixture.

To roll back, disable the flag and redeploy the reviewed release while allowing
the old gateway to drain; no DB rollback or save import is needed. The legacy
reader ignores the additional checkpoint metadata. Do not interrupt an unsaved
actor just to speed up a deploy.

The initial admission limit is 100 account actors and 16 pending upgrades, not a
certified concurrency capacity. This change does not change the hosting plan,
eliminate cold starts, or guarantee frame rate on every device/network.
