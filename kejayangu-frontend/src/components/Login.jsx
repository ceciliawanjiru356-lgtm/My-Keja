import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import api from '../services/api';

export default function Login() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const navigate = useNavigate();

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const formData = new FormData();
    formData.append('username', username);
    formData.append('password', password);

    try {
      const res = await api.post('/login/', formData);

      // Check if Django redirected to the landlord page or returned landlord content
      const finalUrl = res.request?.responseURL || '';
      const htmlText = typeof res.data === 'string' ? res.data : '';

      if (finalUrl.includes('landlord') || htmlText.includes('Landlord dashboard')) {
        localStorage.setItem('role', 'landlord');
        navigate('/landlord');
      } else {
        localStorage.setItem('role', 'tenant');
        navigate('/dashboard');
      }
    } catch (err) {
      setError('Invalid username or password.');
    }
  };

  return (
    <div className="auth-wrapper">
      <div className="auth-card">
        <h1>Login</h1>

        {error && <p style={{ color: 'red' }}>{error}</p>}

        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label htmlFor="username">Username:</label>
            <input
              type="text"
              name="username"
              id="username"
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              required
            />

            <label htmlFor="password">Password:</label>
            <input
              type="password"
              name="password"
              id="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              required
            />
          </div>

          <button type="submit">Login</button>
        </form>

        <p>
          Don&apos;t have an account? <Link to="/">Register here</Link>.
        </p>
      </div>
    </div>
  );
}
