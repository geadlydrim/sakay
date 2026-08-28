import { useState } from "react";
import { CommuterPanel } from "./components/CommuterPanel";
import { DriverPanel } from "./components/DriverPanel";
import { RoleGate } from "./components/RoleGate";
import {
  loadIdentity,
  makeIdentity,
  saveIdentity,
  type Identity,
} from "./lib/identity";
import type { Role } from "./lib/types";

export default function App() {
  const [identity, setIdentity] = useState<Identity | null>(() => loadIdentity());

  function pick(role: Role) {
    const next = makeIdentity(role);
    saveIdentity(next);
    setIdentity(next);
  }

  if (!identity) return <RoleGate onPick={pick} />;

  if (identity.role === "commuter") {
    return <CommuterPanel identity={identity} />;
  }
  return <DriverPanel identity={identity} />;
}
