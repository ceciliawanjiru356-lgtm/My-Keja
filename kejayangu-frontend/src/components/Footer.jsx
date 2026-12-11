import { Link } from 'react-router-dom';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer id="footer" className="footer mt-auto">
      <div className="container">
        <div className="row gy-4">
          <div className="col-lg-3 col-md-6">
            <h4>Estate<span>Agency</span></h4>
            <p>Buy, sell, and rent property with honest advice and a personal touch.</p>
          </div>

          <div className="col-lg-3 col-md-6">
            <h4>Quick Links</h4>
            <ul className="footer-links list-unstyled">
              <li><Link to="/index">Home</Link></li>
              <li><Link to="/dashboard">Dashboard</Link></li>
              <li><Link to="/request-landlord">Landlord</Link></li>
              <li><Link to="/notices">Notices</Link></li>
              <li><Link to="/issues">Issues</Link></li>
              <li><Link to="/login">Login</Link></li>
            </ul>
          </div>

          <div className="col-lg-3 col-md-6">
            <h4>Contact</h4>
            <p><i className="bi bi-geo-alt"></i> Mombasa Road, Nairobi</p>
            <p><i className="bi bi-telephone"></i> +254 700 000 000</p>
            <p><i className="bi bi-envelope"></i> info@estateagency.com</p>
            <p><i className="bi bi-clock"></i> Mon-Sat: 8AM - 6PM</p>
          </div>

          <div className="col-lg-3 col-md-6">
            <h4>Follow Us</h4>
            <div className="social-links d-flex gap-3">
              <a href="#"><i className="bi bi-facebook"></i></a>
              <a href="#"><i className="bi bi-instagram"></i></a>
              <a href="#"><i className="bi bi-twitter-x"></i></a>
              <a href="#"><i className="bi bi-linkedin"></i></a>
            </div>
          </div>
        </div>
      </div>

      <div className="copyright text-center mt-4">
        <p>&copy; {currentYear} <strong>Keja Yangu</strong>. All Rights Reserved.</p>
      </div>
    </footer>
  );
}
