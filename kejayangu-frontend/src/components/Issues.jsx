import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function Issues() {
  const [issues, setIssues] = useState([]);
  const [myUnits, setMyUnits] = useState([]);
  const [unitId, setUnitId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [role, setRole] = useState(localStorage.getItem('role') || 'tenant');
  const [message, setMessage] = useState('');
  const [loading, setLoading] = useState(true);

  const toList = (data) => (Array.isArray(data) ? data : data?.results || []);

  const loadIssuesData = async () => {
    setLoading(true);
    try {
      const [meRes, issuesRes, unitsRes] = await Promise.all([
        api.get('/api/me/'),
        api.get('/api/issues/'),
        api.get('/api/units/'),
      ]);

      const me = meRes.data || {};
      const userRole = me.role || role;
      setRole(userRole);
      setIssues(toList(issuesRes.data));

      if (userRole !== 'landlord') {
        const allUnits = toList(unitsRes.data);
        let assignedUnits = allUnits.filter(
          (u) =>
            (me.id && u.tenant === me.id) ||
            (me.username && u.tenant_username === me.username) ||
            (me.unit_id && u.id === me.unit_id)
        );

        // Fallback if /api/me/ knows unit_id but UnitSerializer didn't include tenant fields
        if (assignedUnits.length === 0 && me.unit_id) {
          assignedUnits = [
            {
              id: me.unit_id,
              unit_number: me.unit_number || `Unit ${me.unit_id}`,
              property_name: '',
            },
          ];
        }

        setMyUnits(assignedUnits);
        if (assignedUnits.length > 0) {
          setUnitId(String(assignedUnits[0].id));
        }
      }
    } catch (err) {
      console.error('ISSUES LOAD ERROR:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadIssuesData();
  }, []);

  const handleCreateIssue = async (e) => {
    e.preventDefault();
    setMessage('');
    try {
      await api.post('/api/issues/', {
        unit: Number(unitId),
        title,
        description,
      });
      setTitle('');
      setDescription('');
      setMessage('Maintenance issue reported!');
      loadIssuesData();
    } catch (err) {
      console.error('CREATE ISSUE ERROR:', err);
      setMessage(
        err.response?.data?.detail ||
          JSON.stringify(err.response?.data) ||
          'Could not submit issue.'
      );
    }
  };

  const handleStatusChange = async (issueId, newStatus) => {
    try {
      await api.patch(`/api/issues/${issueId}/`, { status: newStatus });
      loadIssuesData();
    } catch (err) {
      console.error('UPDATE STATUS ERROR:', err);
    }
  };

  if (loading) {
    return (
      <div className="container dash">
        <p>Loading issues...</p>
      </div>
    );
  }

  return (
    <div className="container dash">
      <div className="dash-top">
        <div>
          <h1>Maintenance Issues 🔧</h1>
          <p className="dash-sub">Report and track repairs for your unit.</p>
        </div>
        <div className="dash-actions">
          <Link
            to={role === 'landlord' ? '/landlord' : '/dashboard'}
            className="btn-dash btn-dash-outline"
          >
            &larr; Back to dashboard
          </Link>
        </div>
      </div>

      {message && <div className="auth-success">{message}</div>}

      {role !== 'landlord' && (
        <form onSubmit={handleCreateIssue} className="dash-card">
          <h2>Report a New Issue</h2>

          <label htmlFor="unit-select">Select Unit</label>
          <select
            id="unit-select"
            value={unitId}
            onChange={(e) => setUnitId(e.target.value)}
            required
            style={{ width: '100%', padding: '8px', marginBottom: '12px' }}
          >
            <option value="">-- Select Your Unit --</option>
            {myUnits.map((u) => (
              <option key={u.id} value={u.id}>
                {(u.property_name || u.property?.name || 'Unit') + ' - ' + u.unit_number}
              </option>
            ))}
          </select>

          <label htmlFor="issue-title">Issue Title</label>
          <input
            type="text"
            id="issue-title"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Leaking kitchen tap"
            required
          />

          <label htmlFor="issue-desc">Description</label>
          <textarea
            id="issue-desc"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the issue..."
            rows="3"
            required
          />

          <button type="submit" className="btn-dash" disabled={!unitId}>
            Submit Issue
          </button>
        </form>
      )}

      <div className="dash-card">
        <h2>{role === 'landlord' ? 'Tenant Issues' : 'My Reported Issues'}</h2>
        {issues.length > 0 ? (
          <div className="table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Unit</th>
                  <th>Title</th>
                  <th>Description</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {issues.map((i) => (
                  <tr key={i.id}>
                    <td>{i.unit_number || i.unit?.unit_number || i.unit}</td>
                    <td><strong>{i.title}</strong></td>
                    <td>{i.description}</td>
                    <td>
                      {role === 'landlord' ? (
                        <select
                          value={i.status}
                          onChange={(e) => handleStatusChange(i.id, e.target.value)}
                        >
                          <option value="open">Open</option>
                          <option value="in_progress">In Progress</option>
                          <option value="resolved">Resolved</option>
                        </select>
                      ) : (
                        <span className={`badge-s ${i.status}`}>
                          {i.status_display || i.status}
                        </span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="dash-empty">No issues recorded yet.</p>
        )}
      </div>
    </div>
  );
}
