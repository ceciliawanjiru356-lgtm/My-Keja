import { useState } from 'react';

export default function Notices() {
  // Toggle between 'landlord' and 'tenant' to preview both views
  const role = 'landlord';

  // Placeholder state matching your Django template variables
  const [properties] = useState([]);
  const [notices, setNotices] = useState([]);

  const [propertyId, setPropertyId] = useState('');
  const [title, setTitle] = useState('');
  const [message, setMessage] = useState('');

  const handlePostNotice = (e) => {
    e.preventDefault();
    if (!title.trim() || !message.trim()) return;

    const selectedProp =
      properties.find((p) => String(p.id) === String(propertyId)) || { name: 'Property' };

    const now = new Date();
    const formattedDate =
      now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }) +
      ', ' +
      now.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

    const newNotice = {
      id: Date.now(),
      title: title.trim(),
      message: message.trim(),
      property: selectedProp,
      posted_by: { username: 'landlord' },
      created_at: formattedDate,
    };

    setNotices([newNotice, ...notices]);
    setPropertyId('');
    setTitle('');
    setMessage('');
  };

  return (
    <div className="container">
      <h1>Notice board</h1>
      <p className="sub">Announcements from your landlord.</p>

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
                    {prop.name} ({prop.location})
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

      {/* Notice list (Visible to both Landlords and Tenants) */}
      <div className="card">
        {notices.length > 0 ? (
          notices.map((n) => (
            <div className="notice" key={n.id}>
              <strong>{n.title}</strong>
              <div>{n.message}</div>
              <div className="meta">
                {n.property.name} · posted by {n.posted_by.username} · {n.created_at}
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
