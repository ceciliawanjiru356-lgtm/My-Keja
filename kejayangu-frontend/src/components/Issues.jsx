import { useState } from 'react';

export default function Issues() {
  const [showForm, setShowForm] = useState(false);
  const [unitId, setUnitId] = useState('');
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');

  // Toggle between 'tenant' and 'landlord' to preview both views
  const role = 'tenant';

  // Placeholder state matching your Django template variables
  const [units] = useState([]);
  const [issues, setIssues] = useState([]);
  const [statusUpdates, setStatusUpdates] = useState({});

  const handleCreateIssue = (e) => {
    e.preventDefault();
    if (!unitId || !title.trim() || !description.trim()) return;

    const selectedUnit = units.find((u) => String(u.id) === String(unitId));
    const newIssue = {
      id: Date.now(),
      title,
      description,
      unit: selectedUnit || { property: { name: 'Property' }, unit_number: unitId },
      created_at: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      status: 'open',
      status_display: 'Open',
    };

    setIssues([newIssue, ...issues]);
    setUnitId('');
    setTitle('');
    setDescription('');
    setShowForm(false);
  };

  const handleUpdateStatus = (e, issueId) => {
    e.preventDefault();
    const newStatus = statusUpdates[issueId];
    if (!newStatus) return;

    const labels = {
      open: 'Open',
      in_progress: 'In progress',
      resolved: 'Resolved',
    };

    setIssues((prev) =>
      prev.map((item) =>
        item.id === issueId
          ? { ...item, status: newStatus, status_display: labels[newStatus] || newStatus }
          : item
      )
    );
  };

  return (
    <div className="container">
      <div className="topbar">
        <div>
          <h1>{role === 'landlord' ? 'Property Issues' : 'My issues'}</h1>
          <p className="sub">
            {role === 'landlord'
              ? 'Maintenance problems reported by your tenants.'
              : 'Problems you have reported.'}
          </p>
        </div>

        {/* Only Tenants see the Report Issue button */}
        {role === 'tenant' && (
          <button
            type="button"
            className="btn"
            onClick={() => setShowForm(true)}
          >
            + Report an issue
          </button>
        )}
      </div>

      {/* Tenant Report Issue Form (Hidden until button clicked) */}
      {role === 'tenant' && showForm && (
        <div id="issue-form" className="card" style={{ marginBottom: '1.5rem' }}>
          <h3>Report a Maintenance Issue</h3>
          <form onSubmit={handleCreateIssue}>
            <div style={{ marginBottom: '10px' }}>
              <label>House / Unit</label>
              <br />
              <select
                name="unit_id"
                value={unitId}
                onChange={(e) => setUnitId(e.target.value)}
                required
                style={{ width: '100%', padding: '8px' }}
              >
                <option value="">-- Select Your Unit --</option>
                {units.map((unit) => (
                  <option key={unit.id} value={unit.id}>
                    {unit.property.name} - Unit {unit.unit_number}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Issue Title</label>
              <br />
              <input
                type="text"
                name="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Leaking kitchen sink"
                required
                style={{ width: '100%', padding: '8px' }}
              />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Description</label>
              <br />
              <textarea
                name="description"
                rows="3"
                value={description}
                onChange={(e) => setDescription(e.target.value)}
                placeholder="Describe the problem in detail..."
                required
                style={{ width: '100%', padding: '8px' }}
              ></textarea>
            </div>

            <button type="submit" className="btn">Submit Issue</button>
            <button
              type="button"
              onClick={() => setShowForm(false)}
              style={{ marginLeft: '8px' }}
            >
              Cancel
            </button>
          </form>
        </div>
      )}

      {/* Issues Table */}
      <div className="card">
        {issues.length > 0 ? (
          <table>
            <thead>
              <tr>
                <th>Title</th>
                <th>Unit</th>
                <th>Description</th>
                <th>Date</th>
                <th>Status</th>
                {role === 'landlord' && <th>Action</th>}
              </tr>
            </thead>
            <tbody>
              {issues.map((i) => (
                <tr key={i.id}>
                  <td><strong>{i.title}</strong></td>
                  <td>{i.unit.property.name} ({i.unit.unit_number})</td>
                  <td>{i.description.length > 80 ? `${i.description.slice(0, 80)}...` : i.description}</td>
                  <td>{i.created_at}</td>
                  <td><span className={`badge ${i.status}`}>{i.status_display}</span></td>

                  {/* Only Landlords can update status */}
                  {role === 'landlord' && (
                    <td>
                      <form onSubmit={(e) => handleUpdateStatus(e, i.id)} style={{ display: 'flex', gap: '6px' }}>
                        <select
                          name="status"
                          value={statusUpdates[i.id] ?? i.status}
                          onChange={(e) => setStatusUpdates({ ...statusUpdates, [i.id]: e.target.value })}
                          style={{ padding: '4px' }}
                        >
                          <option value="open">Open</option>
                          <option value="in_progress">In progress</option>
                          <option value="resolved">Resolved</option>
                        </select>
                        <button type="submit" className="btn">Save</button>
                      </form>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        ) : (
          <p className="empty">
            {role === 'landlord'
              ? 'No issues reported on your properties yet.'
              : 'You have not reported any issues.'}
          </p>
        )}
      </div>
    </div>
  );
}
