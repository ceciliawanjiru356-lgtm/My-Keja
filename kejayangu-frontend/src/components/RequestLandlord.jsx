import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

export default function RequestLandlord() {
  const [existingRequest, setExistingRequest] = useState(null);
  const [isLandlord, setIsLandlord] = useState(false);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const [formData, setFormData] = useState({
    id_number: '',
    phone_number: '',
    property_name: '',
    location: '',
    message: '',
  });

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Ask the server whether this user already has a pending request
  useEffect(() => {
    api
      .get('/api/request-landlord/')
      .then((res) => {
        if (res.data.role === 'landlord') {
          setIsLandlord(true);
        } else if (res.data.pending) {
          setExistingRequest({
            property_name: res.data.property_name,
            location: res.data.location,
            created_at: res.data.created_at,
          });
        }
      })
      .catch((err) => console.log('REQUEST STATUS ERROR:', err))
      .finally(() => setLoading(false));
  }, []);

  const formatErrors = (data) => {
    if (!data || typeof data !== 'object') return 'Could not submit your request. Please try again.';
    return Object.values(data).flat().map(String).join(' ');
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSubmitting(true);

    try {
      const res = await api.post('/api/request-landlord/', {
        id_number: formData.id_number.trim(),
        phone_number: formData.phone_number.replace(/\s+/g, ''),
        property_name: formData.property_name.trim(),
        location: formData.location.trim(),
        message: formData.message.trim(),
      });

      setExistingRequest({
        property_name: formData.property_name.trim(),
        location: formData.location.trim(),
        created_at:
          res.data.created_at ||
          new Date().toLocaleDateString('en-GB', {
            day: '2-digit',
            month: 'short',
            year: 'numeric',
          }),
      });
    } catch (err) {
      console.log('LANDLORD REQUEST ERROR:', err);
      if (err.response) {
        setError(
          err.response.status === 400
            ? formatErrors(err.response.data)
            : `Server said ${err.response.status}: ${JSON.stringify(err.response.data).slice(0, 200)}`
        );
      } else {
        setError(`No response from server: ${err.message}`);
      }
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="container dash">
      <div className="dash-top">
        <div>
          <h1>Become a Landlord 🏢</h1>
          <p className="dash-sub">Submit your property details for admin verification.</p>
        </div>
        <div className="dash-actions">
          <Link className="btn-dash btn-dash-outline" to="/dashboard">
            Back to dashboard
          </Link>
        </div>
      </div>

      <div className="dash-card" style={{ maxWidth: '550px' }}>
        {loading ? (
          <p className="dash-empty">Loading...</p>
        ) : isLandlord ? (
          <div className="auth-alert" role="alert">
            ✅ You are already an approved landlord.{' '}
            <Link to="/landlord">Go to your landlord dashboard</Link>
          </div>
        ) : existingRequest ? (
          <div className="auth-alert" role="alert">
            ⏳ <strong>Request Pending:</strong> You submitted a request for{' '}
            <strong>{existingRequest.property_name}</strong> ({existingRequest.location})
            {existingRequest.created_at ? ` on ${existingRequest.created_at}` : ''}. Please wait for
            admin approval.
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
            {error && <p style={{ color: 'red' }}>{error}</p>}

            <div style={{ marginBottom: '12px' }}>
              <label>National ID Number</label>
              <br />
              <input
                type="text"
                name="id_number"
                value={formData.id_number}
                onChange={handleChange}
                placeholder="e.g., 12345678"
                required
                style={{ width: '100%', padding: '8px' }}
              />
            </div>

            <div style={{ marginBottom: '12px' }}>
              <label>Phone Number (M-Pesa)</label>
              <br />
              <input
                type="tel"
                name="phone_number"
                value={formData.phone_number}
                onChange={handleChange}
                placeholder="e.g., 0712345678"
                required
                style={{ width: '100%', padding: '8px' }}
              />
            </div>

            <div style={{ marginBottom: '12px' }}>
              <label>Property / Apartment Name</label>
              <br />
              <input
                type="text"
                name="property_name"
                value={formData.property_name}
                onChange={handleChange}
                placeholder="e.g., Sunrise Apartments"
                required
                style={{ width: '100%', padding: '8px' }}
              />
            </div>

            <div style={{ marginBottom: '12px' }}>
              <label>Property Location</label>
              <br />
              <input
                type="text"
                name="location"
                value={formData.location}
                onChange={handleChange}
                placeholder="e.g., Juja, Gate A"
                required
                style={{ width: '100%', padding: '8px' }}
              />
            </div>

            <div style={{ marginBottom: '12px' }}>
              <label>Additional Notes (Optional)</label>
              <br />
              <textarea
                name="message"
                rows="3"
                value={formData.message}
                onChange={handleChange}
                placeholder="Number of units, brief description..."
                style={{ width: '100%', padding: '8px' }}
              ></textarea>
            </div>

            <button type="submit" className="btn-dash" disabled={submitting}>
              {submitting ? 'Submitting...' : 'Submit Landlord Request'}
            </button>
          </form>
        )}
      </div>
    </div>
  );
}