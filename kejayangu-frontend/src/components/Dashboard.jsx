import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Dashboard() {
  const [phone, setPhone] = useState('');
  const [notes, setNotes] = useState({});

  // Placeholder state matching your Django template variables
  const user = { first_name: 'Tenant', username: 'tenant' };
  const isLandlord = false;
  const unit = null; // Switch to an object { unit_number: 'A1', rent_amount: 15000, property: { name: 'Sunrise Apartments' } } to preview assigned view
  const latestPayment = null;
  const payments = [];
  const issues = [];
  const notices = [];
  const vacantUnits = [];
  const myRequests = [];

  return (
    <div className="container dash">
      {/* Top bar */}
      <div className="dash-top">
        <div>
          <h1>Hello, {user.first_name || user.username} 👋</h1>
          <p className="dash-sub">Here is what is happening at your home.</p>
        </div>
        <div className="dash-actions">
          {unit && <Link className="btn-dash" to="/issues">+ Report an issue</Link>}
          <Link className="btn-dash" to="/payments">💳 Payments</Link>
          {isLandlord ? (
            <Link className="btn-dash btn-dash-outline" to="/landlord">Landlord dashboard</Link>
          ) : (
            <Link className="btn-dash btn-dash-outline" to="/request-landlord">Become a landlord</Link>
          )}
          <Link to="/login" className="btn-dash btn-dash-outline">Log out</Link>
        </div>
      </div>

      {unit ? (
        <>
          {/* Pay rent with M-Pesa */}
          <form className="dash-card pay-card" onSubmit={(e) => e.preventDefault()}>
            <h2>💳 Pay rent with M-Pesa</h2>
            <div className="pay-amount">KES {Math.round(unit.rent_amount)}</div>
            <label htmlFor="pay-phone">M-Pesa phone number</label>
            <input
              type="tel"
              id="pay-phone"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              placeholder="0712345678"
              required
            />
            <button type="submit" className="btn-pay">Pay now</button>
            <p className="pay-note">You will get a prompt on your phone. Enter your M-Pesa PIN to confirm.</p>
          </form>

          {/* Stats */}
          <div className="stat-grid">
            <div className="dash-card stat">
              <div className="stat-label">My unit</div>
              <div className="stat-value">{unit.unit_number}</div>
              <div className="stat-note">{unit.property.name}</div>
            </div>
            <div className="dash-card stat">
              <div className="stat-label">Monthly rent</div>
              <div className="stat-value">KES {Math.round(unit.rent_amount)}</div>
            </div>
            <div className="dash-card stat">
              <div className="stat-label">Latest rent status</div>
              <div className="stat-value">
                {latestPayment ? (
                  <span className={`badge-s ${latestPayment.status}`}>{latestPayment.status_display}</span>
                ) : (
                  <span className="badge-s pending">No payment yet</span>
                )}
              </div>
              {latestPayment && <div className="stat-note">{latestPayment.month}</div>}
            </div>
          </div>

          {/* Payments and issues */}
          <div className="two-col">
            <div className="dash-card">
              <h2>Recent payments</h2>
              {payments.length > 0 ? (
                <>
                  <div className="table-wrap">
                    <table className="dash-table">
                      <thead>
                        <tr><th>Month</th><th>Amount</th><th>Status</th></tr>
                      </thead>
                      <tbody>
                        {payments.map((p, idx) => (
                          <tr key={idx}>
                            <td>{p.month}</td>
                            <td>KES {Math.round(p.amount)}</td>
                            <td><span className={`badge-s ${p.status}`}>{p.status_display}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                  <p style={{ margin: '12px 0 0' }}><Link to="/payments">View all payments</Link></p>
                </>
              ) : (
                <p className="dash-empty">No payments recorded yet.</p>
              )}
            </div>

            <div className="dash-card">
              <h2>My issues</h2>
              {issues.length > 0 ? (
                <div className="table-wrap">
                  <table className="dash-table">
                    <thead>
                      <tr><th>Issue</th><th>Status</th></tr>
                    </thead>
                    <tbody>
                      {issues.map((i, idx) => (
                        <tr key={idx}>
                          <td>{i.title}</td>
                          <td><span className={`badge-s ${i.status}`}>{i.status_display}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="dash-empty">No issues reported. All good!</p>
              )}
            </div>
          </div>

          {/* Notices */}
          <div className="dash-card">
            <h2>Latest notices</h2>
            {notices.length > 0 ? (
              notices.map((n, idx) => (
                <div className="notice-item" key={idx}>
                  <strong>{n.title}</strong>
                  <div>{n.message}</div>
                  <div className="notice-meta">{n.created_at}</div>
                </div>
              ))
            ) : (
              <p className="dash-empty">No notices right now.</p>
            )}
          </div>
        </>
      ) : (
        <>
          {/* Unassigned Tenant View */}
          <div className="dash-card dash-welcome">
            <div className="welcome-icon">🏠</div>
            <h2>Welcome to Keja Yangu</h2>
            <p>You are not assigned to a unit yet. Browse available vacant units below and send a request to the landlord.</p>
            {!isLandlord && (
              <p>Own a property? <Link to="/request-landlord">Request landlord access</Link>.</p>
            )}
          </div>

          <div className="dash-card">
            <h2>Available Vacant Units 🔑</h2>
            {vacantUnits.length > 0 ? (
              <div className="table-wrap">
                <table className="dash-table">
                  <thead>
                    <tr>
                      <th>Property</th>
                      <th>Location</th>
                      <th>Unit</th>
                      <th>Monthly Rent</th>
                      <th>Request Unit</th>
                    </tr>
                  </thead>
                  <tbody>
                    {vacantUnits.map((u) => (
                      <tr key={u.id}>
                        <td><strong>{u.property.name}</strong></td>
                        <td>{u.property.location}</td>
                        <td>{u.unit_number}</td>
                        <td>KES {Math.round(u.rent_amount)}</td>
                        <td>
                          <form onSubmit={(e) => e.preventDefault()} style={{ display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
                            <input
                              type="text"
                              placeholder="Note (e.g., Moving in Jan)"
                              value={notes[u.id] || ''}
                              onChange={(e) => setNotes({ ...notes, [u.id]: e.target.value })}
                              style={{ padding: '6px', width: '160px' }}
                            />
                            <button type="submit" className="btn-dash">Request Unit</button>
                          </form>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            ) : (
              <p className="dash-empty">No vacant units available at the moment.</p>
            )}
          </div>

          {myRequests.length > 0 && (
            <div className="dash-card">
              <h2>My Unit Requests 📩</h2>
              <div className="table-wrap">
                <table className="dash-table">
                  <thead>
                    <tr><th>Property &amp; Unit</th><th>Date Requested</th><th>Status</th></tr>
                  </thead>
                  <tbody>
                    {myRequests.map((r, idx) => (
                      <tr key={idx}>
                        <td>{r.unit.property.name} - {r.unit.unit_number}</td>
                        <td>{r.created_at}</td>
                        <td><span className={`badge-s ${r.status}`}>{r.status_display}</span></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
