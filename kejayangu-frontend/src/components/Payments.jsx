import { useState, useRef, useEffect } from 'react';
import { Link } from 'react-router-dom';
import api from '../services/api';

const PHONE_RE = /^(?:\+?254|0)[17]\d{8}$/;

export default function Payments({ user }) {
  const isLandlord = user?.role === 'landlord';

  // Payment history state
  const [payments, setPayments] = useState([]);
  const [loadingHistory, setLoadingHistory] = useState(true);

  // STK push & polling state
  const [phone, setPhone] = useState(user?.phone || '');
  const [status, setStatus] = useState('idle'); // idle | sending | waiting | paid | failed
  const [message, setMessage] = useState('');
  const timer = useRef(null);

  const fetchPayments = async () => {
    setLoadingHistory(true);
    try {
      const { data } = await api.get('/api/payments/');
      // Supports both paginated ({ results: [...] }) and plain array ([...]) DRF responses
      setPayments(Array.isArray(data) ? data : data.results || []);
    } catch (err) {
      console.error('FETCH PAYMENTS ERROR:', err);
    } finally {
      setLoadingHistory(false);
    }
  };

  useEffect(() => {
    fetchPayments();
    return () => clearInterval(timer.current);
  }, []);

  useEffect(() => {
    if (user?.phone && !phone) {
      setPhone(user.phone);
    }
  }, [user]);

  const poll = (paymentId) => {
    let tries = 0;
    clearInterval(timer.current);
    timer.current = setInterval(async () => {
      tries += 1;
      try {
        const { data } = await api.get(`/api/payments/${paymentId}/`);
        if (data.status === 'paid') {
          clearInterval(timer.current);
          setStatus('paid');
          setMessage('Payment received. Thank you!');
          fetchPayments(); // Refresh payment table automatically
          return;
        }
        if (data.status === 'failed') {
          clearInterval(timer.current);
          setStatus('failed');
          setMessage('The payment was cancelled or failed. You can try again.');
          fetchPayments();
          return;
        }
      } catch (err) {
        console.log('PAYMENT STATUS ERROR:', err);
      }
      if (tries >= 20) {
        clearInterval(timer.current);
        setStatus('failed');
        setMessage('No confirmation yet. If money was deducted, it will show up in your payments shortly.');
      }
    }, 3000);
  };

  const handlePay = async (e) => {
    e.preventDefault();
    const cleaned = phone.replace(/\s+/g, '');
    if (!PHONE_RE.test(cleaned)) {
      setStatus('failed');
      setMessage('Enter a valid Kenyan number, e.g. 0712345678 or +254712345678.');
      return;
    }

    setStatus('sending');
    setMessage('Sending the payment request...');

    try {
      const { data } = await api.post('/api/pay-rent/', { phone: cleaned });
      setStatus('waiting');
      setMessage('Check your phone and enter your M-Pesa PIN.');
      poll(data.payment_id);
    } catch (err) {
      console.log('PAY RENT ERROR:', err);
      setStatus('failed');
      setMessage(
        err.response?.data?.detail ||
          (err.response
            ? `Could not start the payment (${err.response.status}).`
            : `No response from server: ${err.message}`)
      );
    }
  };

  const busy = status === 'sending' || status === 'waiting';

  const getBadgeClass = (paymentStatus) => {
    const s = (paymentStatus || '').toLowerCase();
    if (s === 'paid' || s === 'completed') return 'bg-success';
    if (s === 'pending') return 'bg-warning text-dark';
    return 'bg-danger';
  };

  const formatDate = (dateStr) => {
    if (!dateStr) return '-';
    return new Date(dateStr).toLocaleDateString('en-GB', {
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    });
  };

  return (
    <div className="container py-4">
      {/* Header Section */}
      <div className="d-flex justify-content-between align-items-center mb-4">
        <div>
          <h1 className="h3 mb-1">Payments 💳</h1>
          <p className="text-muted mb-0">
            {isLandlord
              ? 'Rent payments from your tenants.'
              : 'Pay your rent with M-Pesa and see your payment history.'}
          </p>
        </div>

        <div>
          <Link
            to={isLandlord ? '/landlord' : '/dashboard'}
            className="btn btn-outline-secondary"
          >
            &larr; Back to dashboard
          </Link>
        </div>
      </div>

      {/* Status Alert Message */}
      {message && (
        <div
          className={`alert ${
            status === 'paid'
              ? 'alert-success'
              : status === 'failed'
              ? 'alert-danger'
              : 'alert-info'
          } mb-4`}
          role="alert"
        >
          {message}
        </div>
      )}

      {/* Tenants Only: M-Pesa STK Push Form */}
      {!isLandlord && (
        <div className="card shadow-sm mb-4">
          <div className="card-body">
            <h2 className="h5 card-title">Pay rent</h2>
            <p className="card-text text-muted small">
              Enter your M-Pesa number. You will get a prompt on your phone to enter your PIN.
            </p>

            <form onSubmit={handlePay} className="row g-3 align-items-end">
              <div className="col-md-8">
                <label htmlFor="phone" className="form-label">
                  M-Pesa Phone Number
                </label>
                <input
                  type="tel"
                  className="form-control"
                  id="phone"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  placeholder="e.g. 0712345678 or +254712345678"
                  disabled={busy}
                  required
                />
              </div>
              <div className="col-md-4">
                <button
                  type="submit"
                  className="btn btn-success w-100"
                  disabled={busy}
                >
                  {busy ? 'Waiting...' : 'Pay rent with M-Pesa'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Payment History Section */}
      <div className="card shadow-sm">
        <div className="card-header bg-white d-flex justify-content-between align-items-center py-3">
          <h2 className="h5 mb-0">Payment history</h2>
          <button
            type="button"
            onClick={fetchPayments}
            className="btn btn-sm btn-outline-primary"
            disabled={loadingHistory}
          >
            {loadingHistory ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        <div className="card-body p-0">
          {loadingHistory ? (
            <div className="p-4 text-center text-muted">Loading payments...</div>
          ) : payments.length > 0 ? (
            <div className="table-responsive">
              <table className="table table-hover align-middle mb-0">
                <thead className="table-light">
                  <tr>
                    <th>Date</th>
                    <th>Month</th>
                    <th>Unit</th>
                    {isLandlord && <th>Tenant</th>}
                    <th>Amount</th>
                    <th>Receipt</th>
                    <th>Status</th>
                  </tr>
                </thead>
                <tbody>
                  {payments.map((p) => (
                    <tr key={p.id}>
                      <td>{formatDate(p.date)}</td>
                      <td>{p.month}</td>
                      <td>{p.unit_number || p.unit?.unit_number || p.unit}</td>
                      {isLandlord && (
                        <td>{p.tenant_username || p.tenant?.username || p.tenant}</td>
                      )}
                      <td>KES {Number(p.amount).toLocaleString()}</td>
                      <td>{p.mpesa_receipt || '-'}</td>
                      <td>
                        <span className={`badge ${getBadgeClass(p.status)}`}>
                          {p.status_display || p.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          ) : (
            <div className="p-4 text-center text-muted">
              No payments recorded yet.
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
