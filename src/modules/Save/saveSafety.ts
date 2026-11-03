export type LocalStore = Pick<Storage, "getItem" | "setItem" | "removeItem">;
type Validator = (value: unknown) => boolean;

export function validSnapshot(raw: string | null, validate: Validator): raw is string {
  if (!raw || raw.length > 10_000_000) return false;
  try { return validate(JSON.parse(raw)); } catch { return false; }
}

export function readSnapshot(storage: LocalStore, key: string, validate: Validator) {
  const raw = storage.getItem(key);
  if (raw === null) return { raw: null, status: "empty" as const };
  if (validSnapshot(raw, validate)) return { raw, status: "saved" as const };
  const backup = storage.getItem(key + ".backup");
  if (validSnapshot(backup, validate)) return { raw: backup, status: "recovered" as const };
  return { raw: null, status: "damaged" as const };
}

export function writeSnapshot(storage: LocalStore, key: string, text: string, validate: Validator, replaceDamaged = false) {
  if (!validSnapshot(text, validate)) throw Error("The new save is invalid. Your old save is unchanged.");
  const old = storage.getItem(key);
  if (old !== null) {
    if (validSnapshot(old, validate)) storage.setItem(key + ".backup", old);
    else {
      if (!replaceDamaged && !validSnapshot(storage.getItem(key + ".backup"), validate)) {
        throw Error("Your save needs help. Open Parent Dashboard → Save & backups.");
      }
      // Keep the damaged original for recovery; never silently replace it.
      storage.setItem(key + ".damaged", old);
    }
  }
  storage.setItem(key, text);
  try {
    if (typeof window !== 'undefined' && typeof Event !== 'undefined' && /^pokemon-adventure-save-v2-slot-[123]$/.test(key)) {
      window.dispatchEvent(new Event('skysprig-local-save'));
    }
  } catch { /* A notification failure never invalidates a completed local save. */ }
}
