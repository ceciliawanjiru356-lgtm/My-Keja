import { useState, useEffect, useCallback } from 'react';
import api from '../services/api';

const toList = (res) => (Array.isArray(res.data) ? res.data : res.data?.results || []);

const formatDate = (value) => {
  if (!value) return '';
  const d = new Date(value);
  if (Number.isNaN(d.getTime())) return String(value);
  return (
    d.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) +
    ', ' +
    d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })
  );
};

export default function Notices() {
  // Saved at login by Login.jsx
  const role = localStorage.getItem('role') || 'tenant';

  const [properties, setProperties] = useState([]);
  const [notices, setNotices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [success, setSuccess] = useState('');

  const [propertyId, setPropertyId] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');

  const loadNotices = useCallback(async () => {
    try {
      const res = await api.get('/api/notices/');
      setNotices(toList(res));
      setError('');
    } catch (err) {
      console.log('NOTICES LOAD ERROR:', err);
      setError(
        err.response
          ? `Could not load notices (${err.response.status}).`
          : `No response from server: ${err.message}`
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadNotices();
  }, [loadNotices]);

  // Landlords need their properties for the dropdown
  useEffect(() => {
    if (role !== 'landlord') return;
    api
      .get('/api/properties/')
      .then((res) => setProperties(toList(res)))
      .catch((err) => console.log('PROPERTIES LOAD ERROR:', err));
  }, [role]);

  const handlePostNotice = async (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;
    setError('');
    setSuccess('');

    try {
      await api.post('/api/notices/', {
        property: propertyId,
        title: title.trim(),
        message: message.trim(),
      });
      setPropertyId('');
      setTitle('');
      setMessage('');
      setSuccess('Notice posted!');
      loadNotices();
    } catch (err) {
      console.log('POST NOTICE ERROR:', err);
      setError(
        err.response
          ? `Could not post notice (${err.response.status}): ${JSON.stringify(err.response.data)}`
          : `No response from server: ${err.message}`
      );
    }
  };

  const propertyLabel = (n) =>
    n.property_name || (n.property && typeof n.property === 'object' ? n.property.name : '') || '';

  const authorLabel = (n) =>
    n.posted_by_name ||
    (n.posted_by && typeof n.posted_by === 'object' ? n.posted_by.username : '') ||
    'landlord';

  return (
    <div className="container">
      <h1>Notice board</h1>
      <p className="sub">Announcements from your landlord.</p>

      {error && <p style={{ color: 'red' }}>{error}</p>}
      {success && <p style={{ color: 'green' }}>{success}</p>}

      {/* Only approved landlords can see and submit this form */}
      {role === 'landlord' && (
        <div className="card" style={{ marginBottom: '1.5rem' }}>
          <h3>Post a New Notice</h3>
          <form onSubmit={handlePostNotice}>
            <div style={{ marginBottom: '10px' }}>
              <label>Property</label>
              <br />
              <select
                name="property_id"
                value={propertyId}
                onChange={(e) => setPropertyId(e.target.value)}
                required
                style={{ width: '100%', padding: '8px' }}
              >
                <option value="">-- Select Property --</option>
                {properties.map((prop) => (
                  <option key={prop.id} value={prop.id}>
                    {prop.name}
                    {prop.location ? ` (${prop.location})` : ''}
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Title</label>
              <br />
              <input
                type="text"
                name="title"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="e.g., Water Maintenance"
                required
                style={{ width: '100%', padding: '8px' }}
              />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Message</label>
              <br />
              <textarea
                name="message"
                rows="3"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your announcement here..."
                required
                style={{ width: '100%', padding: '8px' }}
              ></textarea>
            </div>

            <button type="submit" className="btn">Post Notice</button>
          </form>
        </div>
      )}

      {/* Notice list (visible to both landlords and tenants) */}
      <div className="card">
        {loading ? (
          <p className="empty">Loading notices...</p>
        ) : notices.length > 0 ? (
          notices.map((n) => (
            <div className="notice" key={n.id}>
              <strong>{n.title}</strong>
              <div>{n.message}</div>
              <div className="meta">
                {propertyLabel(n)} · posted by {authorLabel(n)} · {formatDate(n.created_at)}
              </div>
            </div>
          ))
        ) : (
          <p className="empty">No notices yet.</p>
        )}
      </div>
    </div>
  );
}