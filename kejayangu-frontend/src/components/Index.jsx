import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function Home() {
  const navigate = useNavigate();

  // Check if user is logged in (matches {% if user.is_authenticated %})
  const isAuthenticated = Boolean(localStorage.getItem('access_token'));

  const [formData, setFormData] = useState({
    username: '',
    email: '',
    phone: '',
    password1: '',
    password2: '',
  });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleChange = (e) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  // Turns the backend's error object into one readable message
  const formatErrors = (data) => {
    if (!data || typeof data !== 'object') return 'Registration failed. Please try again.';
    return Object.values(data)
      .flat()
      .map(String)
      .join(' ');
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setError('');

    const cleanPhone = formData.phone.replace(/\s+/g, '');
    const phoneOk = /^(\+254|0)[17]\d{8}$/.test(cleanPhone);

    if (!phoneOk) {
      setError('Enter a valid Kenyan phone number, e.g. 0712345678 or +254712345678.');
      return;
    }

    if (formData.password1 !== formData.password2) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    try {
      // remove any old session so it is not sent with the register request
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');

      const res = await api.post('/api/register/', { ...formData, phone: cleanPhone });

      localStorage.setItem('access_token', res.data.access);
      localStorage.setItem('refresh_token', res.data.refresh);
      localStorage.setItem('role', res.data.role);
      localStorage.setItem('username', res.data.username || '');
      localStorage.setItem('first_name', res.data.first_name || '');

      navigate('/dashboard');
    } catch (err) {
      console.log('REGISTER ERROR:', err);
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
      setLoading(false);
    }
  };

  return (
    <>
      {/* Hero */}
      <section className="hero">
        <div className="container text-center">
          <h1 className="hero-title">Your estate, all in one place.</h1>
          <p className="hero-text">
            Pay rent, report issues and stay updated with your landlord, without the stress.
          </p>

          {isAuthenticated ? (
            <div className="d-flex justify-content-center gap-3 flex-wrap">
              <Link to="/dashboard" className="btn btn-light btn-lg">
                Go to my dashboard
              </Link>
              <a href="#features" className="btn btn-outline-light btn-lg">
                Learn more
              </a>
            </div>
          ) : (
            <div className="hero-form mx-auto">
              <h2>Create your account</h2>

              {error && (
                <div className="alert alert-danger py-2" role="alert">
                  {error}
                </div>
              )}

              <form onSubmit={handleRegister}>
                <input
                  type="text"
                  name="username"
                  placeholder="Username"
                  aria-label="Username"
                  autoComplete="username"
                  value={formData.username}
                  onChange={handleChange}
                  required
                />
                <br /><br />
                <input
                  type="email"
                  name="email"
                  placeholder="Email"
                  aria-label="Email"
                  autoComplete="email"
                  value={formData.email}
                  onChange={handleChange}
                  required
                />
                <br /><br />
                <input
                  type="tel"
                  name="phone"
                  placeholder="Phone e.g. +254 712 345 678"
                  aria-label="Phone number"
                  autoComplete="tel"
                  value={formData.phone}
                  onChange={handleChange}
                  required
                />
                <br /><br />
                <input
                  type="password"
                  name="password1"
                  placeholder="Password"
                  aria-label="Password"
                  autoComplete="new-password"
                  value={formData.password1}
                  onChange={handleChange}
                  required
                />
                <br /><br />
                <input
                  type="password"
                  name="password2"
                  placeholder="Confirm password"
                  aria-label="Confirm password"
                  autoComplete="new-password"
                  value={formData.password2}
                  onChange={handleChange}
                  required
                />
                <br /><br />
                <button type="submit" className="btn btn-light btn-lg w-100" disabled={loading}>
                  {loading ? 'Creating account...' : 'Register'}
                </button>
              </form>

              <p className="hero-signin">
                Already have an account? <Link to="/login">Sign in</Link>
              </p>
              <a href="#features" className="btn btn-outline-light mt-2">
                Learn more
              </a>
            </div>
          )}
        </div>
      </section>

      {/* Features */}
      <section id="features" className="container section">
        <h2 className="text-center mb-4">What you can do</h2>
        <div className="row g-4">
          <div className="col-md-4">
            <div className="card feature h-100">
              <div className="feature-icon">💰</div>
              <h3>Pay rent</h3>
              <p>See your rent status and payment history at a glance. Pay with M-Pesa right from your dashboard.</p>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card feature h-100">
              <div className="feature-icon">🛠️</div>
              <h3>Report issues</h3>
              <p>Leaking tap or broken gate light? Report it in seconds and track when it gets fixed.</p>
            </div>
          </div>
          <div className="col-md-4">
            <div className="card feature h-100">
              <div className="feature-icon">📢</div>
              <h3>Stay informed</h3>
              <p>Get notices from your landlord about water shutdowns, meetings and more.</p>
            </div>
          </div>
        </div>
      </section>

      {/* How it works */}
      <section className="container section">
        <h2 className="text-center mb-4">How it works</h2>
        <div className="row g-4 text-center">
          <div className="col-md-4">
            <div className="step-number">1</div>
            <h3 className="h6">Create your account</h3>
            <p className="sub">Register as a tenant or landlord. Landlords are approved by the admin.</p>
          </div>
          <div className="col-md-4">
            <div className="step-number">2</div>
            <h3 className="h6">Sign in</h3>
            <p className="sub">Open your personal dashboard.</p>
          </div>
          <div className="col-md-4">
            <div className="step-number">3</div>
            <h3 className="h6">Manage your home</h3>
            <p className="sub">Pay, report and read notices.</p>
          </div>
        </div>
      </section>
    </>
  );
}