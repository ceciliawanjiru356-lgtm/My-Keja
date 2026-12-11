import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function LandlordDashboard() {
  const [showAddUnit, setShowAddUnit] = useState(false);

  const user = { first_name: 'Landlord', username: 'landlord' };
  const [properties] = useState([]);
  const [units, setUnits] = useState([]);
  const [recentPayments] = useState([]);
  const [openIssues] = useState([]);

  const [newUnit, setNewUnit] = useState({
    property_id: '',
    unit_number: '',
    rent_amount: '',
    tenant_username: '',
  });

  const [tenantInputs, setTenantInputs] = useState({});

  const totalUnits = units.length;
  const occupied = units.filter((u) => Boolean(u.tenant)).length;
  const vacant = totalUnits - occupied;
  const expected = units.reduce((sum, u) => sum + Number(u.rent_amount || 0), 0);
  const collected = recentPayments
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const pending = Math.max(0, expected - collected);
  const rate = expected > 0 ? Math.round((collected / expected) * 100) : 0;

  const handleAddUnit = (e) => {
    e.preventDefault();
    const selectedProp =
      properties.find((p) => String(p.id) === String(newUnit.property_id)) || properties[0];

    const created = {
      id: Date.now(),
      property: selectedProp || { name: 'Property' },
      unit_number: newUnit.unit_number,
      rent_amount: Number(newUnit.rent_amount),
      tenant: newUnit.tenant_username.trim()
        ? { username: newUnit.tenant_username.trim(), full_name: newUnit.tenant_username.trim() }
        : null,
    };

    setUnits([...units, created]);
    setNewUnit({ property_id: '', unit_number: '', rent_amount: '', tenant_username: '' });
    setShowAddUnit(false);
  };

  const handleAssignTenant = (e, unitId) => {
    e.preventDefault();
    const username = (tenantInputs[unitId] ?? '').trim();
    setUnits((prev) =>
      prev.map((u) =>
        u.id === unitId
          ? { ...u, tenant: username ? { username, full_name: username } : null }
          : u
      )
    );
  };

  return (
    <div className="container dash">
      <div className="dash-top">
        <div>
          <h1>Landlord dashboard 🏢</h1>
          <p className="dash-sub">
            Welcome, {user.first_name || user.username}. Here is how your properties are doing.
          </p>
        </div>
        <div className="dash-actions">
          <Link className="btn-dash" to="/notices">+ Post a notice</Link>
          <Link className="btn-dash btn-dash-outline" to="/payments">Payments</Link>
          <Link className="btn-dash btn-dash-outline" to="/issues">Issues</Link>
          <Link className="btn-dash btn-dash-outline" to="/dashboard">My tenant view</Link>
        </div>
      </div>

      {properties.length > 0 ? (
        <>
          <div className="stat-grid">
            <div className="dash-card stat">
              <div className="stat-label">Properties</div>
              <div className="stat-value">{properties.length}</div>
              <div className="stat-note">
                {totalUnits} unit{totalUnits === 1 ? '' : 's'} in total
              </div>
            </div>
            <div className="dash-card stat">
              <div className="stat-label">Occupancy</div>
              <div className="stat-value">{occupied} / {totalUnits}</div>
              <div className="stat-note">{vacant} vacant</div>
            </div>
            <div className="dash-card stat">
              <div className="stat-label">Expected rent</div>
              <div className="stat-value">KES {Math.round(expected)}</div>
              <div className="stat-note">per month</div>
            </div>
            <div className="dash-card stat">
              <div className="stat-label">Collected</div>
              <div className="stat-value ok">KES {Math.round(collected)}</div>
              <div className="stat-note">{rate}% of expected</div>
            </div>
            <div className="dash-card stat">
              <div className="stat-label">Pending</div>
              <div className="stat-value warn">KES {Math.round(pending)}</div>
              <div className="stat-note">awaiting payment</div>
            </div>
            <div className="dash-card stat">
              <div className="stat-label">Open issues</div>
              <div className={`stat-value ${openIssues.length > 0 ? 'bad' : ''}`}>
                {openIssues.length}
              </div>
              <div className="stat-note">need attention</div>
            </div>
          </div>

          <div className="dash-card">
            <h2>Rent collection</h2>
            <progress className="rent-progress" value={rate} max="100">
              {rate}%
            </progress>
            <p className="dash-empty" style={{ marginTop: '8px' }}>
              {rate}% of expected rent collected
            </p>
          </div>

          <div className="dash-card">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
              <h2 style={{ margin: 0 }}>My units</h2>
              <button type="button" className="btn-dash" onClick={() => setShowAddUnit(true)}>
                + Add Unit
              </button>
            </div>

            {showAddUnit && (
              <div
                id="add-unit-form"
                style={{
                  background: 'rgba(0,0,0,0.03)',
                  padding: '12px',
                  borderRadius: '8px',
                  marginBottom: '1rem',
                }}
              >
                <form onSubmit={handleAddUnit}>
                  <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px' }}>
                    <select
                      name="property_id"
                      value={newUnit.property_id || properties[0]?.id || ''}
                      onChange={(e) => setNewUnit({ ...newUnit, property_id: e.target.value })}
                      required
                      style={{ padding: '8px' }}
                    >
                      {properties.map((prop) => (
                        <option key={prop.id} value={prop.id}>
                          {prop.name}
                        </option>
                      ))}
                    </select>
                    <input
                      type="text"
                      name="unit_number"
                      placeholder="Unit No. (e.g., A1)"
                      value={newUnit.unit_number}
                      onChange={(e) => setNewUnit({ ...newUnit, unit_number: e.target.value })}
                      required
                      style={{ padding: '8px' }}
                    />
                    <input
                      type="number"
                      step="0.01"
                      name="rent_amount"
                      placeholder="Monthly Rent (KES)"
                      value={newUnit.rent_amount}
                      onChange={(e) => setNewUnit({ ...newUnit, rent_amount: e.target.value })}
                      required
                      style={{ padding: '8px' }}
                    />
                    <input
                      type="text"
                      name="tenant_username"
                      placeholder="Tenant Username (optional)"
                      value={newUnit.tenant_username}
                      onChange={(e) => setNewUnit({ ...newUnit, tenant_username: e.target.value })}
                      style={{ padding: '8px' }}
                    />
                  </div>
                  <div style={{ marginTop: '10px', display: 'flex', gap: '8px' }}>
                    <button type="submit" className="btn-dash">Save Unit</button>
                    <button
                      type="button"
                      className="btn-dash btn-dash-outline"
                      onClick={() => setShowAddUnit(false)}
                    >
                      Cancel
                    </button>
                  </div>
                </form>
              </div>
            )}

            <div className="table-wrap">
              <table className="dash-table">
                <thead>
                  <tr>
                    <th>Property</th>
                    <th>Unit</th>
                    <th>Tenant</th>
                    <th>Rent</th>
                    <th>Status</th>
                    <th>Assign / Vacate</th>
                  </tr>
                </thead>
                <tbody>
                  {units.length > 0 ? (
                    units.map((u) => (
                      <tr key={u.id}>
                        <td>{u.property.name}</td>
                        <td>{u.unit_number}</td>
                        <td>{u.tenant ? (u.tenant.full_name || u.tenant.username) : '-'}</td>
                        <td>KES {Math.round(u.rent_amount)}</td>
                        <td>
                          {u.tenant ? (
                            <span className="badge-s paid">Occupied</span>
                          ) : (
                            <span className="badge-s pending">Vacant</span>
                          )}
                        </td>
                        <td>
                          <form onSubmit={(e) => handleAssignTenant(e, u.id)} style={{ display: 'flex', gap: '6px' }}>
                            <input
                              type="text"
                              value={tenantInputs[u.id] !== undefined ? tenantInputs[u.id] : (u.tenant?.username || '')}
                              onChange={(e) => setTenantInputs({ ...tenantInputs, [u.id]: e.target.value })}
                              placeholder="Username (blank=vacate)"
                              style={{ padding: '4px', width: '150px' }}
                            />
                            <button type="submit" className="btn-dash">Update</button>                             
                          </form>
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td colSpan="6" className="dash-empty">
                        No units yet. Click "+ Add Unit" above to create one.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div className="two-col">
            <div className="dash-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <h2 style={{ margin: 0 }}>Recent payments</h2>
                <Link to="/payments" style={{ fontSize: '0.9rem' }}>View all →</Link>
              </div>
              {recentPayments.length > 0 ? (
                <div className="table-wrap">
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th>Unit</th>
                        <th>Tenant</th>
                        <th>Amount</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {recentPayments.map((p, idx) => (
                        <tr key={idx}>
                          <td>{p.unit.unit_number}</td>
                          <td>{p.tenant.username}</td>
                          <td>KES {Math.round(p.amount)}</td>
                          <td><span className={`badge-s ${p.status}`}>{p.status_display}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="dash-empty">No payments recorded yet.</p>
              )}
            </div>

            <div className="dash-card">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '0.5rem' }}>
                <h2 style={{ margin: 0 }}>Open issues</h2>
                <Link to="/issues" style={{ fontSize: '0.9rem' }}>Manage all →</Link>
              </div>
              {openIssues.length > 0 ? (
                <div className="table-wrap">
                  <table className="dash-table">
                    <thead>
                      <tr>
                        <th>Unit</th>
                        <th>Issue</th>
                        <th>Status</th>
                      </tr>
                    </thead>
                    <tbody>
                      {openIssues.map((i, idx) => (
                        <tr key={idx}>
                          <td>{i.unit.unit_number}</td>
                          <td>
                            {i.title}
                            <div className="stat-note">by {i.reported_by.username}, {i.created_at}</div>
                          </td>
                          <td><span className={`badge-s ${i.status}`}>{i.status_display}</span></td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              ) : (
                <p className="dash-empty">No open issues. All good!</p>
              )}
            </div>
          </div>
        </>
      ) : (
        <div className="dash-card dash-welcome">
          <div className="welcome-icon">🏢</div>
          <h2>No properties yet</h2>
          <p>
            Your landlord access is approved, but no property is linked to your account yet. Ask the admin to add your property, then your units, tenants and payments will appear here.
          </p>
        </div>
      )}
    </div>
  );
}

