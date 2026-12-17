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
    console.log('NEW LOGIN CODE RUNNING');
    setError('');

    try {
      // remove any old token so it isn't sent with the login request
      localStorage.removeItem('access_token');
      localStorage.removeItem('refresh_token');

      const res = await api.post('/api/login/', { username, password });

      localStorage.setItem('access_token', res.data.access);
      localStorage.setItem('refresh_token', res.data.refresh);
      localStorage.setItem('role', res.data.role);
      localStorage.setItem('username', res.data.username);
      localStorage.setItem('first_name', res.data.first_name || '');

      navigate(res.data.role === 'landlord' ? '/landlord' : '/dashboard');
    } catch (err) {
      console.log('LOGIN ERROR:', err);
      if (err.response) {
        setError(
          err.response.status === 401
            ? 'Invalid username or password.'
            : `Server said ${err.response.status}: ${JSON.stringify(err.response.data)}`
        );
      } else {
        setError(`No response from server: ${err.message}`);
      }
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