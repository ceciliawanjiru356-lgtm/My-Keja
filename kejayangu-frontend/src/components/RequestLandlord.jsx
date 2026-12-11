import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function RequestLandlord() {
  // Placeholder state matching your Django template context
  const [existingRequest, setExistingRequest] = useState(null);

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

  const handleSubmit = (e) => {
    e.preventDefault();
    const today = new Date().toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });

    setExistingRequest({
      property_name: formData.property_name.trim(),
      location: formData.location.trim(),
      created_at: today,
    });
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
        {existingRequest ? (
          <div className="auth-alert" role="alert">
            ⏳ <strong>Request Pending:</strong> You submitted a request for{' '}
            <strong>{existingRequest.property_name}</strong> ({existingRequest.location}) on{' '}
            {existingRequest.created_at}. Please wait for admin approval.
          </div>
        ) : (
          <form onSubmit={handleSubmit}>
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

            <button type="submit" className="btn-dash">
              Submit Landlord Request
            </button>
          </form>
        )}
      </div>
    </div>
  );
}
