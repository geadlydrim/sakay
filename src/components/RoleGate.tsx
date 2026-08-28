type Props = {
  onPick: (role: "commuter" | "driver") => void;
};

export function RoleGate({ onPick }: Props) {
  return (
    <div className="gate">
      <div className="gate-inner">
        <p className="brand">Tabi</p>
        <h1>Flag a taxi that’s already coming your way.</h1>
        <p className="lede">
          Grab-style apps pull a car off-route to you. Regular white taxis already
          cruise the roadside. Tabi is just a brighter raised hand — metered, no
          booking fee.
        </p>
        <p className="story">
          A friend waited too long for Grab (~₱200), then flagged a taxi on the
          same road (~₱85). Same trip. Government meter.
        </p>
        <div className="role-cards">
          <button type="button" className="role-card" onClick={() => onPick("commuter")}>
            <span className="role-kicker">Commuter</span>
            <strong>I’m waiting on the roadside</strong>
            <span>Unos a signal. Taxis already headed this way can see you.</span>
          </button>
          <button type="button" className="role-card" onClick={() => onPick("driver")}>
            <span className="role-kicker">Driver</span>
            <strong>I’m driving a taxi</strong>
            <span>Only people ahead on your heading show up. No detour.</span>
          </button>
        </div>
        <p className="gate-foot">
          Metered white taxis. No booking fee. Drivers only see people ahead.
        </p>
      </div>
    </div>
  );
}
