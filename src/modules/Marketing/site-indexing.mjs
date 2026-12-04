// Explicit owner decision: keep every page/resource out of search for now.
// Changing an environment variable, Host or query must never unlock indexing.
// Enable only after a new approval, a source change, checks and deployment.
export const SITE_INDEXING_ENABLED=false;

// Keep the privacy draft out of production until it has been reviewed.
export const PRIVACY_POLICY_APPROVED=false;
