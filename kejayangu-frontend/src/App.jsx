import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import Home from './components/Index';
import Login from './components/Login';
import Dashboard from './components/Dashboard';
import Landlord from './components/Landlord';
import RequestLandlord from './components/RequestLandlord';
import Notices from './components/Notices';
import Issues from './components/issues';
import Payments from './components/Payments';

export default function App() {
  return (
    <BrowserRouter>
      <div className="d-flex flex-column min-vh-100">
        <Navbar />
        <main className="flex-grow-1">
          <Routes>
            <Route path="/index" element={<Home />} />
            <Route path="/login" element={<Login />} />
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/landlord" element={<Landlord />} />
            <Route path="/request-landlord" element={<RequestLandlord />} />
            <Route path="/notices" element={<Notices />} />
            <Route path="/issues" element={<Issues />} />
            <Route path="/payments" element={<Payments />} />

            {/* Fallback to Home if a route doesn't match */}
            <Route path="*" element={<Navigate to="/index" replace />} />
          </Routes>
        </main>
        <Footer />
      </div>
    </BrowserRouter>
  );
}
