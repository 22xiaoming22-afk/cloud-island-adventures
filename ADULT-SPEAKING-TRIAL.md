# One adult, one speaking trial

The ordinary game keeps its network voice route disabled. This separate parent
page (`/parents/adult-speaking`) requires a verified and admitted account, an
operator-issued private ticket, and a live Auth session. There is no public
enrollment method or client-writable grant. Do not issue tickets to children.

Store only a SHA-256 digest of a random 24-byte base64url ticket, its intended
Auth user and a short claim deadline in the private grant table. Deliver the
ticket separately from the login; never put it in a URL, repository or log.
Disable a grant by marking it stopped. No grant or missing credentials disables
the trial. Replays, later logins, expired sessions and a fourth attempt are
refused by the database. Do not renew automatically.

The adult confirms before starting; the same ticket and session are required for
each answer. Recording begins only on explicit interaction. No recordings,
transcripts, answers, rewards or child progress are saved. A reservation UUID
is consumed before an upstream call and not refunded after ambiguous failure.
Only bounded audio and an authored, fixed rubric go to the provider. The browser
gets a boolean, not provider credentials. No provider retention guarantee is
implied. Routine automated checks use synthetic, local-only fixtures.
