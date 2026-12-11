import { useState } from 'react';
import { Link } from 'react-router-dom';

export default function Payments() {
  // Toggle between 'tenant' and 'landlord' to preview both views
  const role = 'tenant';

  const [showForm, setShowForm] = useState(false);

  // Placeholder state matching your Django template variables
  const [units] = useState([]);
  const [payments, setPayments] = useState([]);

  const [unitId, setUnitId] = useState('');
  const [month, setMonth] = useState('');
  const [amount, setAmount] = useState('');
  const [mpesaCode, setMpesaCode] = useState('');

  const handleMakePayment = (e) => {
    e.preventDefault();
    if (!month.trim() || !amount || !mpesaCode.trim()) return;

    const selectedUnit =
      units.find((u) => String(u.id) === String(unitId)) || { unit_number: unitId || 'Unit 1' };

    const newPayment = {
      id: Date.now(),
      date: new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }),
      month: month.trim(),
      unit: selectedUnit,
      tenant: { username: 'tenant' },
      amount: Number(amount),
      status: 'pending',
      status_display: 'Pending',
      mpesa_code: mpesaCode.trim().toUpperCase(),
    };

    setPayments([newPayment, ...payments]);
    setUnitId('');
    setMonth('');
    setAmount('');
    setMpesaCode('');
    setShowForm(false);
  };

  const handleConfirmPayment = (e, paymentId) => {
    e.preventDefault();
    setPayments((prev) =>
      prev.map((p) =>
        p.id === paymentId ? { ...p, status: 'paid', status_display: 'Paid' } : p
      )
    );
  };

  return (
    <div className="container dash">
      <div className="dash-top">
        <div>
          <h1>Payments 💰</h1>
          <p className="dash-sub">
            {role === 'landlord'
              ? 'Rent payments submitted by your tenants.'
              : 'Your rent payment history.'}
          </p>
        </div>
        <div className="dash-actions">
          {role === 'tenant' && (
            <button
              type="button"
              className="btn-dash"
              onClick={() => setShowForm(true)}
            >
              + Make Payment
            </button>
          )}
          <Link className="btn-dash btn-dash-outline" to="/dashboard">
            Back to dashboard
          </Link>
        </div>
      </div>

      {/* Tenant Make Payment Form (Hidden until button clicked) */}
      {role === 'tenant' && showForm && (
        <div id="payment-form" className="dash-card" style={{ marginBottom: '1.5rem' }}>
          <h3>Submit Rent Payment</h3>
          <form onSubmit={handleMakePayment}>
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
                    {unit.property.name} - {unit.unit_number} (Rent: KES {Math.round(unit.rent_amount)})
                  </option>
                ))}
              </select>
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Month</label>
              <br />
              <input
                type="text"
                name="month"
                value={month}
                onChange={(e) => setMonth(e.target.value)}
                placeholder="e.g., December 2026"
                required
                style={{ width: '100%', padding: '8px' }}
              />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>Amount (KES)</label>
              <br />
              <input
                type="number"
                step="0.01"
                name="amount"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="e.g., 15000"
                required
                style={{ width: '100%', padding: '8px' }}
              />
            </div>

            <div style={{ marginBottom: '10px' }}>
              <label>M-Pesa Code</label>
              <br />
              <input
                type="text"
                name="mpesa_code"
                value={mpesaCode}
                onChange={(e) => setMpesaCode(e.target.value)}
                placeholder="e.g., SLB78XYZ90"
                required
                style={{ width: '100%', padding: '8px' }}
              />
            </div>

            <button type="submit" className="btn-dash">
              Submit Payment
            </button>
            <button
              type="button"
              className="btn-dash btn-dash-outline"
              onClick={() => setShowForm(false)}
              style={{ marginLeft: '8px' }}
            >
              Cancel
            </button>
          </form>
        </div>
      )}

      {/* Payments History Table */}
      <div className="dash-card">
        {payments.length > 0 ? (
          <div className="table-wrap">
            <table className="dash-table">
              <thead>
                <tr>
                  <th>Date</th>
                  <th>Month</th>
                  <th>Unit</th>
                  <th>Tenant</th>
                  <th>Amount</th>
                  <th>Status</th>
                  <th>M-Pesa Code</th>
                  {role === 'landlord' && <th>Action</th>}
                </tr>
              </thead>
              <tbody>
                {payments.map((p) => (
                  <tr key={p.id}>
                    <td>{p.date}</td>
                    <td>{p.month}</td>
                    <td>{p.unit.unit_number}</td>
                    <td>{p.tenant.username}</td>
                    <td>KES {Math.round(p.amount)}</td>
                    <td>
                      <span className={`badge-s ${p.status}`}>{p.status_display}</span>
                    </td>
                    <td>{p.mpesa_code || '-'}</td>

                    {/* Only Landlords can approve pending payments */}
                    {role === 'landlord' && (
                      <td>
                        {p.status === 'pending' ? (
                          <form onSubmit={(e) => handleConfirmPayment(e, p.id)}>
                            <button type="submit" className="btn-dash">
                              Confirm Paid
                            </button>
                          </form>
                        ) : (
                          <span>✓ Verified</span>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <p className="dash-empty">No payments yet.</p>
        )}
      </div>
    </div>
  );
}
