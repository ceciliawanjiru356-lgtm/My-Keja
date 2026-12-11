import { Link } from 'react-router-dom';

export default function Navbar() {
  return (
    <nav className="navbar navbar-expand-lg navbar-dark site-nav">
      <div className="container">
        <Link className="navbar-brand fw-bold text-white" to="/">
          Keja Yangu
        </Link>

        <button
          className="navbar-toggler"
          type="button"
          data-bs-toggle="collapse"
          data-bs-target="#navbarSupportedContent"
          aria-controls="navbarSupportedContent"
          aria-expanded="false"
          aria-label="Toggle navigation"
        >
          <span className="navbar-toggler-icon"></span>
        </button>

        <div className="collapse navbar-collapse" id="navbarSupportedContent">
          <ul className="navbar-nav ms-auto mb-2 mb-lg-0 gap-1">
            <li className="nav-item">
              <Link className="nav-link" to="/index">Home</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/dashboard">Dashboard</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/notices">Notices</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/issues">Issues</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/landlord">Landlord</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/payments">Payments</Link>
            </li>
            <li className="nav-item">
              <Link className="nav-link" to="/login">Login</Link>
            </li>
          </ul>

          <form
            className="d-flex ms-lg-3 mt-2 mt-lg-0"
            role="search"
            onSubmit={(e) => e.preventDefault()}
          >
            <input
              className="form-control form-control-sm me-2"
              type="search"
              placeholder="Search"
              aria-label="Search"
            />
            <button className="btn btn-light btn-sm fw-semibold" type="submit">
              Search
            </button>
          </form>
        </div>
      </div>
    </nav>
  );
}
