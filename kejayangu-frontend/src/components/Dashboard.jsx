import { useEffect, useState, useCallback } from "react";

/* ------------------------------------------------------------------
   SETTINGS: change these to match your project
------------------------------------------------------------------ */
// Use the prefix that worked when you opened /units/ in the browser
const API = "http://127.0.0.1:8000/estate/api";

const URL = {
  me: `${API}/me/`,
  units: `${API}/units/`,
  vacant: `${API}/units/vacant/`,
  issues: `${API}/issues/`,
  notices: `${API}/notices/`,
  requests: `${API}/unit-requests/`,
};

// Tries the usual names your login might have saved the JWT under
const getToken = () =>
  ["access", "access_token", "token", "accessToken"]
    .map((k) => localStorage.getItem(k))
    .find(Boolean);

/* ------------------------------------------------------------------
   Helpers
------------------------------------------------------------------ */
async function api(name, url, options = {}) {
  const res = await fetch(url, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: `Bearer ${getToken()}`,
      ...(options.headers || {}),
    },
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) {
    const detail =
      data.detail ||
      (typeof data === "object" ? Object.values(data).flat().join(" ") : "") ||
      "";
    throw new Error(`${name}: ${res.status} ${detail}`.trim());
  }
  return data;
}

const asList = (data) => (Array.isArray(data) ? data : data.results || []);
const money = (n) => `KES ${Math.round(Number(n || 0)).toLocaleString()}`;
const niceDate = (d) =>
  d ? new Date(d).toLocaleDateString("en-GB", { day: "2-digit", month: "short", year: "numeric" }) : "";
const label = (s) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : "");

function Badge({ status }) {
  return <span className={`td-badge td-${status}`}>{label(status)}</span>;
}

/* ------------------------------------------------------------------
   Dashboard
------------------------------------------------------------------ */
export default function Dashboard() {
  const [me, setMe] = useState(null);
  const [units, setUnits] = useState([]);
  const [vacant, setVacant] = useState(null); // null = vacant endpoint not loaded
  const [issues, setIssues] = useState([]);
  const [notices, setNotices] = useState([]);
  const [requests, setRequests] = useState([]);
  const [notes, setNotes] = useState({});
  const [flash, setFlash] = useState(null);
  const [problems, setProblems] = useState([]);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    const jobs = [
      ["me", URL.me, (d) => setMe(d)],
      ["units", URL.units, (d) => setUnits(asList(d))],
      ["units/vacant", URL.vacant, (d) => setVacant(asList(d))],
      ["issues", URL.issues, (d) => setIssues(asList(d))],
      ["notices", URL.notices, (d) => setNotices(asList(d))],
      ["unit-requests", URL.requests, (d) => setRequests(asList(d))],
    ];

    // Each endpoint loads on its own, so one failure cannot blank the page
    const results = await Promise.allSettled(jobs.map(([name, url]) => api(name, url)));
    const failed = [];
    results.forEach((r, i) => {
      if (r.status === "fulfilled") jobs[i][2](r.value);
      else failed.push(r.reason.message);
    });
    setProblems(failed);
    setLoading(false);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  async function requestUnit(unitId) {
    try {
      await api("unit-requests", URL.requests, {
        method: "POST",
        body: JSON.stringify({ unit: unitId, message: notes[unitId] || "" }),
      });
      setNotes((n) => ({ ...n, [unitId]: "" }));
      setFlash({ type: "ok", text: "Request sent. Waiting for landlord approval." });
      load();
    } catch (e) {
      setFlash({ type: "err", text: e.message });
    }
  }

  if (loading) return <p className="td-loading">Loading your dashboard…</p>;

  // Units that belong to the signed-in user
   // Units that belong to the signed-in user
  const meUser = me?.user || me;
  const isMine = (u) => {
    if (!u.tenant && !u.tenant_username) return false;
    if (!meUser) return true;
    return (
      String(u.tenant) === String(meUser.id) ||
      u.tenant_username === meUser.username
    );
  };
  const myUnits = units.filter(isMine);


  // Vacant units: use the dedicated endpoint, or fall back to the main list
  const vacantUnits = vacant ?? units.filter((u) => !u.tenant && !u.tenant_username);

  const pendingUnitIds = requests.filter((r) => r.status === "pending").map((r) => r.unit);

  return (
    <div className="td">
      <style>{css}</style>

      {/* Top bar */}
      <header className="td-top">
        <div>
          <h1>Hello, {me?.first_name || me?.username || "there"} 👋</h1>
          <p className="td-sub">Here is what is happening at your home.</p>
        </div>
        <div className="td-actions">
          {myUnits.length > 0 && <a className="td-btn" href="/estate/issues/">+ Report an issue</a>}
        </div>
      </header>

      {problems.length > 0 && (
        <div className="td-flash err" role="alert">
          <strong>Some data could not load:</strong>
          <ul style={{ margin: "6px 0 0 18px" }}>
            {problems.map((p) => (
              <li key={p}>{p}</li>
            ))}
          </ul>
        </div>
      )}

      {flash && (
        <div className={`td-flash ${flash.type}`} role="alert" onClick={() => setFlash(null)}>
          {flash.text}
        </div>
      )}

      {myUnits.length > 0 ? (
        <>
          {/* Assigned unit table */}
          <section className="td-section">
            <div className="td-head">
              <h2>My assigned unit{myUnits.length > 1 ? "s" : ""}</h2>
            </div>
            <div className="td-card td-scroll">
              <table className="td-table">
                <thead>
                  <tr>
                    <th>Property</th>
                    <th>Location</th>
                    <th>Unit</th>
                    <th>Monthly Rent</th>
                  </tr>
                </thead>
                <tbody>
                  {myUnits.map((u) => (
                    <tr key={u.id}>
                      <td><strong>{u.property_name}</strong></td>
                      <td>{u.location}</td>
                      <td>{u.unit_number}</td>
                      <td>{money(u.rent_amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>

          {/* My issues */}
          <section className="td-section">
            <div className="td-head"><h2>My issues</h2></div>
            <div className="td-card td-scroll">
              {issues.length ? (
                <table className="td-table">
                  <thead>
                    <tr><th>Issue</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {issues.map((i) => (
                      <tr key={i.id}>
                        <td>{i.title}</td>
                        <td><Badge status={i.status} /></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              ) : (
                <p className="td-empty">No issues reported. All good!</p>
              )}
            </div>
          </section>

          {/* Notices */}
          <section className="td-section">
            <div className="td-head"><h2>Latest notices</h2></div>
            <div className="td-card">
              {notices.length ? (
                notices.slice(0, 5).map((n) => (
                  <div className="td-notice" key={n.id}>
                    <strong>{n.title}</strong>
                    <div>{n.message}</div>
                    <small>{niceDate(n.created_at)}</small>
                  </div>
                ))
              ) : (
                <p className="td-empty">No notices right now.</p>
              )}
            </div>
          </section>
        </>
      ) : (
        <div className="td-card td-welcome">
          <div style={{ fontSize: 40 }}>🏠</div>
          <h2>Welcome to Keja Yangu</h2>
          <p>You are not assigned to a unit yet. Browse the vacant units below and send a request to the landlord.</p>
        </div>
      )}

      {/* Available vacant units table */}
      <section className="td-section">
        <div className="td-head">
          <h2>Available vacant units 🔑</h2>
          <span className="td-count">{vacantUnits.length} available</span>
        </div>

        <div className="td-card td-scroll">
          {vacantUnits.length ? (
            <table className="td-table">
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Location</th>
                  <th>Unit</th>
                  <th>Monthly Rent</th>
                  <th>Request</th>
                </tr>
              </thead>
              <tbody>
                {vacantUnits.map((u) => {
                  const alreadyRequested = pendingUnitIds.includes(u.id);
                  return (
                    <tr key={u.id}>
                      <td><strong>{u.property_name}</strong></td>
                      <td>{u.location}</td>
                      <td>{u.unit_number}</td>
                      <td>{money(u.rent_amount)}</td>
                      <td>
                        <div className="td-inline">
                          <input
                            type="text"
                            placeholder="Note (e.g. Moving in Jan)"
                            value={notes[u.id] || ""}
                            onChange={(e) => setNotes((n) => ({ ...n, [u.id]: e.target.value }))}
                            disabled={alreadyRequested}
                          />
                          <button
                            className="td-btn td-primary"
                            onClick={() => requestUnit(u.id)}
                            disabled={alreadyRequested}
                          >
                            {alreadyRequested ? "Pending" : "Request"}
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          ) : (
            <p className="td-empty">No vacant units available at the moment.</p>
          )}
        </div>
      </section>

      {/* My unit requests */}
      {requests.length > 0 && (
        <section className="td-section">
          <div className="td-head">
            <h2>My unit requests 📩</h2>
            <span className="td-count">{requests.length}</span>
          </div>
          <div className="td-card td-scroll">
            <table className="td-table">
              <thead>
                <tr><th>Property &amp; Unit</th><th>Date Requested</th><th>Status</th></tr>
              </thead>
              <tbody>
                {requests.map((r) => (
                  <tr key={r.id}>
                    <td>{r.unit_label}</td>
                    <td>{niceDate(r.created_at)}</td>
                    <td><Badge status={r.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      )}
    </div>
  );
}
const css = `
.td { max-width: 1100px; margin: 0 auto; padding: 24px 16px 64px; font-family: system-ui, sans-serif; color: #1f171a; }
.td h1 { margin: 0; font-size: 1.6rem; color: #831843; }
.td h2 { margin: 0; font-size: 1.25rem; color: #9d174d; }
.td-sub { margin: 4px 0 0; color: #7e5263; }
.td-top { display: flex; justify-content: space-between; align-items: flex-start; gap: 16px; flex-wrap: wrap; }
.td-actions { display: flex; gap: 8px; flex-wrap: wrap; }
.td-section { margin-top: 32px; }
.td-head { display: flex; align-items: baseline; justify-content: space-between; gap: 12px; margin-bottom: 14px; flex-wrap: wrap; }
.td-count { font-size: .85rem; color: #be185d; background: #fce7f3; padding: 3px 10px; border-radius: 999px; font-weight: 500; }
.td-card { background: #ffffff; border: 1px solid #fbcfe8; border-radius: 12px; padding: 16px; box-shadow: 0 2px 8px rgba(219, 39, 119, 0.04); }
.td-scroll { overflow-x: auto; }
.td-table { width: 100%; border-collapse: collapse; font-size: .95rem; }
.td-table th { text-align: left; font-weight: 600; color: #9d174d; padding: 10px; border-bottom: 1px solid #fbcfe8; white-space: nowrap; background: #fff5f9; }
.td-table td { padding: 12px 10px; border-bottom: 1px solid #fdf2f8; vertical-align: middle; }
.td-table tr:last-child td { border-bottom: 0; }
.td-inline { display: flex; gap: 8px; align-items: center; }
.td-inline input { padding: 7px 10px; border: 1px solid #f9a8d4; border-radius: 8px; width: 190px; box-sizing: border-box; }
.td-inline input:focus { outline: none; border-color: #db2777; box-shadow: 0 0 0 3px #fce7f3; }
.td-btn { display: inline-block; padding: 8px 14px; border-radius: 8px; border: 1px solid #f9a8d4; background: #ffffff; color: #9d174d; text-decoration: none; cursor: pointer; font-size: .9rem; font-weight: 500; transition: all .15s ease; }
.td-btn:hover:not(:disabled) { background: #fdf2f8; border-color: #f472b6; }
.td-btn:disabled { opacity: .55; cursor: not-allowed; }
.td-primary { background: #db2777; border-color: #db2777; color: #ffffff; }
.td-primary:hover:not(:disabled) { background: #be185d; border-color: #be185d; }
.td-badge { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: .8rem; font-weight: 600; background: #fce7f3; color: #9d174d; }
.td-approved, .td-resolved { background: #d1fae5; color: #065f46; }
.td-pending, .td-open { background: #fef3c7; color: #92400e; }
.td-rejected { background: #fee2e2; color: #991b1b; }
.td-notice { padding: 10px 0; border-bottom: 1px solid #fdf2f8; }
.td-notice:last-child { border-bottom: 0; }
.td-notice small { color: #7e5263; font-size: .85rem; }
.td-empty { color: #7e5263; margin: 0; }
.td-welcome { text-align: center; margin-top: 24px; }
.td-flash { margin-top: 16px; padding: 10px 14px; border-radius: 8px; }
.td-flash.ok { background: #fce7f3; color: #9d174d; border: 1px solid #f9a8d4; cursor: pointer; }
.td-flash.err { background: #fee2e2; color: #991b1b; }
.td-loading { padding: 40px; text-align: center; color: #be185d; }
`;
