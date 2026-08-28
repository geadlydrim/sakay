import type { Role } from "./types";

export type Identity = {
  id: string;
  name: string;
  role: Role;
};

const ROLE_KEY = "tabi-role";
const ID_KEY = "tabi-id";
const NAME_KEY = "tabi-name";

function shortId(): string {
  return crypto.randomUUID().replace(/-/g, "").slice(0, 8);
}

export function makeIdentity(role: Role): Identity {
  const id = shortId();
  const name =
    role === "commuter"
      ? `Commuter ${id.slice(0, 4).toUpperCase()}`
      : `Taxi ${String(Math.floor(100 + Math.random() * 900))}`;
  return { id, name, role };
}

export function loadIdentity(): Identity | null {
  const role = sessionStorage.getItem(ROLE_KEY) as Role | null;
  const id = sessionStorage.getItem(ID_KEY);
  const name = sessionStorage.getItem(NAME_KEY);
  if (role !== "commuter" && role !== "driver") return null;
  if (!id || !name) return null;
  return { id, name, role };
}

export function saveIdentity(identity: Identity) {
  sessionStorage.setItem(ROLE_KEY, identity.role);
  sessionStorage.setItem(ID_KEY, identity.id);
  sessionStorage.setItem(NAME_KEY, identity.name);
}

export function clearIdentity() {
  sessionStorage.removeItem(ROLE_KEY);
  sessionStorage.removeItem(ID_KEY);
  sessionStorage.removeItem(NAME_KEY);
}
