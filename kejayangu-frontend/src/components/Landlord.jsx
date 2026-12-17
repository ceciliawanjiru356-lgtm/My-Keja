import { useState, useEffect } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function Landlord() {
  const navigate = useNavigate();

  const [user, setUser] = useState({ first_name: '', username: '' });
  const [properties, setProperties] = useState([]);
  const [units, setUnits] = useState([]);
  const [requests, setRequests] = useState([]);
  const [payments, setPayments] = useState([]);
  const [issues, setIssues] = useState([]);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState('');
  const [error, setError] = useState('');

  const [showAddProperty, setShowAddProperty] = useState(false);
  const [newProperty, setNewProperty] = useState({ name: '', location: '' });

  const [showAddUnit, setShowAddUnit] = useState(false);
  const [newUnit, setNewUnit] = useState({
    property_id: '',
    unit_number: '',
    rent_amount: '',
    tenant_username: '',
  });

  const [tenantInputs, setTenantInputs] = useState({});

  const toList = (data) => (Array.isArray(data) ? data : data?.results || []);

  const describeError = (err, fallback) => {
    if (err.response) {
      const detail = err.response.data?.detail;
      return detail
        ? String(detail)
        : `${fallback} (${err.response.status}): ${JSON.stringify(err.response.data).slice(0, 200)}`;
    }
    return `No response from server: ${err.message}`;
  };

  // Loads / reloads everything on the dashboard
  const loadLandlordData = async () => {
    try {
      const [meRes, propRes, unitRes, reqRes, payRes, issueRes] = await Promise.allSettled([
        api.get('/api/me/'),
        api.get('/api/properties/'),
        api.get('/api/units/'),
        api.get('/api/unit-requests/'),
        api.get('/api/payments/'),
        api.get('/api/issues/'),
      ]);

      if (meRes.status === 'fulfilled') setUser(meRes.value.data);
      if (propRes.status === 'fulfilled') setProperties(toList(propRes.value.data));
      if (unitRes.status === 'fulfilled') setUnits(toList(unitRes.value.data));
      if (reqRes.status === 'fulfilled') setRequests(toList(reqRes.value.data));
      if (payRes.status === 'fulfilled') setPayments(toList(payRes.value.data));
      if (issueRes.status === 'fulfilled') setIssues(toList(issueRes.value.data));
    } catch (err) {
      console.error('LANDLORD LOAD ERROR:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadLandlordData();
  }, []);

  // ---- Properties ----
  const handleAddProperty = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.post('/api/properties/', newProperty);
      setNewProperty({ name: '', location: '' });
      setShowAddProperty(false);
      setMessage('Property saved!');
      loadLandlordData();
    } catch (err) {
      console.error('ADD PROPERTY ERROR:', err);
      setError(describeError(err, 'Could not save property'));
    }
  };

  // ---- Units ----
  const handleAddUnit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    try {
      await api.post('/api/units/', {
        property: newUnit.property_id || properties[0]?.id,
        unit_number: newUnit.unit_number,
        rent_amount: newUnit.rent_amount,
        tenant_username: newUnit.tenant_username.trim() || null,
      });
      setNewUnit({ property_id: '', unit_number: '', rent_amount: '', tenant_username: '' });
      setShowAddUnit(false);
      setMessage('Unit added!');
      loadLandlordData();
    } catch (err) {
      console.error('ADD UNIT ERROR:', err);
      setError(describeError(err, 'Could not save unit'));
    }
  };

  const handleAssignTenant = async (e, unitId) => {
    e.preventDefault();
    setError('');
    setMessage('');
    const username = (tenantInputs[unitId] ?? '').trim();
    try {
      await api.patch(`/api/units/${unitId}/`, { tenant_username: username || null });
      setTenantInputs((prev) => {
        const copy = { ...prev };
        delete copy[unitId];
        return copy;
      });
      setMessage(username ? 'Tenant assigned.' : 'Unit vacated.');
      loadLandlordData();
    } catch (err) {
      console.error('ASSIGN ERROR:', err);
      setError(describeError(err, 'Could not update unit'));
    }
  };

  // ---- Tenant unit requests ----
  const handleApprove = async (requestId) => {
    setError('');
    setMessage('');
    try {
      await api.post(`/api/unit-requests/${requestId}/approve/`);
      setMessage('Unit request approved and tenant assigned!');
      loadLandlordData();
    } catch (err) {
      console.error('APPROVE ERROR:', err);
      setError(describeError(err, 'Could not approve request'));
    }
  };

  const handleReject = async (requestId) => {
    setError('');
    setMessage('');
    try {
      await api.post(`/api/unit-requests/${requestId}/reject/`);
      setMessage('Unit request rejected.');
      loadLandlordData();
    } catch (err) {
      console.error('REJECT ERROR:', err);
      setError(describeError(err, 'Could not reject request'));
    }
  };

  const handleLogout = () => {
    localStorage.clear();
    navigate('/login');
  };

  // ---- Numbers for the stat cards ----
  const isOccupied = (u) => Boolean(u.tenant || u.tenant_username || u.tenant_name);
  const pendingRequests = requests.filter((r) => r.status === 'pending');
  const openIssues = issues.filter((i) => i.status !== 'resolved');
  const occupied = units.filter(isOccupied).length;
  const vacant = units.length - occupied;
  const expected = units
    .filter(isOccupied)
    .reduce((sum, u) => sum + Number(u.rent_amount || 0), 0);
  const collected = payments
    .filter((p) => p.status === 'paid')
    .reduce((sum, p) => sum + Number(p.amount || 0), 0);
  const rate = expected > 0 ? Math.min(100, Math.round((collected / expected) * 100)) : 0;

  const tenantLabel = (u) => u.tenant_name || u.tenant_username || '-';

  if (loading) {
    return (
      <div className="container dash">
        <p>Loading landlord dashboard...</p>
      </div>
    );
  }

  return (
    <div className="container dash">
      {/* Top Bar */}
      <div className="dash-top">
        <div>
          <h1>Landlord Dashboard 🏢</h1>
          <p className="dash-sub">
            Welcome, {user.first_name || user.username || 'Landlord'}. Manage your properties, units,
            tenant requests, and rent.
          </p>
        </div>
        <div className="dash-actions">
          <Link className="btn-dash" to="/notices">+ Post Notice</Link>
          <Link className="btn-dash" to="/issues">Issues ({issues.length})</Link>
          <Link className="btn-dash" to="/payments">💳 Payments</Link>
          <button type="button" onClick={handleLogout} className="btn-dash btn-dash-outline">
            Log out
          </button>
        </div>
      </div>

      {message && (
        <div className="auth-success" role="alert">
          {message}
        </div>
      )}
      {error && <p style={{ color: 'red' }}>{error}</p>}

      {/* Stat cards */}
      {properties.length > 0 && (
        <div className="stat-grid">
          <div className="dash-card stat">
            <div className="stat-label">Properties</div>
            <div className="stat-value">{properties.length}</div>
            <div className="stat-note">{units.length} unit{units.length === 1 ? '' : 's'} in total</div>
          </div>
          <div className="dash-card stat">
            <div className="stat-label">Occupancy</div>
            <div className="stat-value">{occupied} / {units.length}</div>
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
            <div className="stat-label">Open issues</div>
            <div className={`stat-value ${openIssues.length > 0 ? 'bad' : ''}`}>{openIssues.length}</div>
            <div className="stat-note">need attention</div>
          </div>
        </div>
      )}

      {/* Properties */}
      <div className="dash-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ margin: 0 }}>My Properties ({properties.length})</h2>
          <button type="button" className="btn-dash" onClick={() => setShowAddProperty(true)}>
            + Add Property
          </button>
        </div>

        {(showAddProperty || properties.length === 0) && (
          <form
            onSubmit={handleAddProperty}
            style={{
              background: 'rgba(0,0,0,0.03)',
              padding: '12px',
              borderRadius: '8px',
              marginBottom: '1rem',
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '10px' }}>
              <input
                type="text"
                placeholder="Property name (e.g., Sunrise Apartments)"
                value={newProperty.name}
                onChange={(e) => setNewProperty({ ...newProperty, name: e.target.value })}
                required
                style={{ padding: '8px' }}
              />
              <input
                type="text"
                placeholder="Location (e.g., Juja, Gate A)"
                value={newProperty.location}
                onChange={(e) => setNewProperty({ ...newProperty, location: e.target.value })}
                required
                style={{ padding: '8px' }}
              />
            </div>
            <div style={{ marginTop: '10px', display: 'flex', gap: '8px' }}>
              <button type="submit" className="btn-dash">Save Property</button>
              {properties.length > 0 && (
                <button
                  type="button"
                  className="btn-dash btn-dash-outline"
                  onClick={() => setShowAddProperty(false)}
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        )}

        {properties.length > 0 ? (
          <div className="table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Name</th>
                  <th>Location</th>
                </tr>
              </thead>
              <tbody>
                {properties.map((p) => (
                  <tr key={p.id}>
                    <td><strong>{p.name}</strong></td>
                    <td>{p.location || '-'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="dash-empty">No properties yet. Add your first property above.</p>
        )}
      </div>

      {/* Pending Tenant Unit Requests */}
      <div className="dash-card">
        <h2>Pending Unit Requests 📩 ({pendingRequests.length})</h2>
        {pendingRequests.length > 0 ? (
          <div className="table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Tenant</th>
                  <th>Property &amp; Unit</th>
                  <th>Note</th>
                  <th>Action</th>
                </tr>
              </thead>
              <tbody>
                {pendingRequests.map((r) => (
                  <tr key={r.id}>
                    <td><strong>{r.tenant_username || r.tenant?.username || r.tenant}</strong></td>
                    <td>{r.unit_label || `Unit ${r.unit_number || r.unit}`}</td>
                    <td>{r.message || '-'}</td>
                    <td style={{ display: 'flex', gap: '8px' }}>
                      <button type="button" className="btn-dash" onClick={() => handleApprove(r.id)}>
                        Approve
                      </button>
                      <button
                        type="button"
                        className="btn-dash btn-dash-outline"
                        onClick={() => handleReject(r.id)}
                      >
                        Reject
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="dash-empty">No pending unit requests.</p>
        )}
      </div>

      {/* Units */}
      <div className="dash-card">
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '1rem' }}>
          <h2 style={{ margin: 0 }}>My Units ({units.length})</h2>
          {properties.length > 0 && (
            <button type="button" className="btn-dash" onClick={() => setShowAddUnit(true)}>
              + Add Unit
            </button>
          )}
        </div>

        {showAddUnit && (
          <form
            onSubmit={handleAddUnit}
            style={{
              background: 'rgba(0,0,0,0.03)',
              padding: '12px',
              borderRadius: '8px',
              marginBottom: '1rem',
            }}
          >
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: '10px' }}>
              <select
                value={newUnit.property_id || properties[0]?.id || ''}
                onChange={(e) => setNewUnit({ ...newUnit, property_id: e.target.value })}
                required
                style={{ padding: '8px' }}
              >
                {properties.map((prop) => (
                  <option key={prop.id} value={prop.id}>{prop.name}</option>
                ))}
              </select>
              <input
                type="text"
                placeholder="Unit No. (e.g., A1)"
                value={newUnit.unit_number}
                onChange={(e) => setNewUnit({ ...newUnit, unit_number: e.target.value })}
                required
                style={{ padding: '8px' }}
              />
              <input
                type="number"
                step="0.01"
                placeholder="Monthly Rent (KES)"
                value={newUnit.rent_amount}
                onChange={(e) => setNewUnit({ ...newUnit, rent_amount: e.target.value })}
                required
                style={{ padding: '8px' }}
              />
              <input
                type="text"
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
        )}

        {units.length > 0 ? (
          <div className="table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Property</th>
                  <th>Unit</th>
                  <th>Monthly Rent</th>
                  <th>Tenant</th>
                  <th>Status</th>
                  <th>Assign / Vacate</th>
                </tr>
              </thead>
              <tbody>
                {units.map((u) => (
                  <tr key={u.id}>
                    <td>{u.property_name || u.property?.name || '-'}</td>
                    <td><strong>{u.unit_number}</strong></td>
                    <td>{'KES ' + Math.round(Number(u.rent_amount || 0))}</td>
                    <td>{tenantLabel(u)}</td>
                    <td>
                      <span className={`badge-s ${isOccupied(u) ? 'paid' : 'pending'}`}>
                        {isOccupied(u) ? 'Occupied' : 'Vacant'}
                      </span>
                    </td>
                    <td>
                      <form
                        onSubmit={(e) => handleAssignTenant(e, u.id)}
                        style={{ display: 'flex', gap: '6px' }}
                      >
                        <input
                          type="text"
                          value={
                            tenantInputs[u.id] !== undefined
                              ? tenantInputs[u.id]
                              : u.tenant_username || ''
                          }
                          onChange={(e) => setTenantInputs({ ...tenantInputs, [u.id]: e.target.value })}
                          placeholder="Username (blank=vacate)"
                          style={{ padding: '4px', width: '150px' }}
                        />
                        <button type="submit" className="btn-dash">Update</button>
                      </form>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="dash-empty">
            {properties.length > 0
              ? 'No units added yet. Click "+ Add Unit" above.'
              : 'Add a property first, then you can add units.'}
          </p>
        )}
      </div>
    </div>
  );
}