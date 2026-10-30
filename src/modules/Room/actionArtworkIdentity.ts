// A matching head alone is not proof that a separately painted action wears
// the selected outfit. Keep the canonical body unless the exact body/action
// pair has been reviewed for clothing, proportions and all directional frames.
// The legacy whole-body strike sheets fail that requirement; retain the files
// for refinement, but do not silently equip their different painted costume.
const APPROVED_ACTION_PAIRS: Readonly<Record<string, readonly string[]>> = {};
export function matchingActionArtwork(body: string, action: string | undefined): boolean {
 return !!action && !!APPROVED_ACTION_PAIRS[body]?.includes(action);
}
