import React, { useState, useEffect, useRef} from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { getRestros } from '../api/data.js';

function Login() {
  const [restros, setRestros] = useState([]);
  const [restrosError, setRestrosError] = useState(null);

  const [restaurantEmail, setRestaurantEmail] = useState('');
  const [password, setPassword] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');

  const navigate = useNavigate();
  const restaurantEmailRef = useRef(null);

  const [showPassword, setShowPassword] = useState(false);

  const fetchRestros = async () => {
    setRestrosError(null);
    try {
      const response = await getRestros();
      setRestros(response.data);
    } catch (error) {
      console.error('Error fetching restaurants:', error);
      setRestrosError('Unable to load restaurants. Please try again later.');
    }
  };

  useEffect(() => {
    fetchRestros();
    restaurantEmailRef.current?.focus();
  }, []);

  const handleLogin = (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');

    if (restrosError) {
      setErrorMessage("Unable to login. Please try again later.");
      setTimeout(() => setErrorMessage(''), 3000);
      return;
    }

    const matchedRestro = restros.find(
      (restro) =>
        restro.email.toLowerCase() === restaurantEmail.toLowerCase() &&
        restro.password === password
    );

    if (matchedRestro) {
      localStorage.setItem(
        'loggedInRestro',
        JSON.stringify({
          restaurant_id: matchedRestro.restaurant_id,
          email: matchedRestro.email,
          name: matchedRestro.name,
        })
      );
      setSuccessMessage('Login successful! Redirecting...');
      setTimeout(() => setSuccessMessage(''), 3000);
      setTimeout(() => navigate('/'), 2000);
      setTimeout(() => window.dispatchEvent(new Event("authChanged")), 2000);
    } else {
      setErrorMessage('Invalid restaurant email or password.');
      setRestaurantEmail('');
      setPassword('');
      setTimeout(() => setErrorMessage(''), 3000);
      restaurantEmailRef.current?.focus();
    }
  };

  return (
    <div className="container d-flex align-items-center justify-content-center" style={{ minHeight: '90vh' }}>
      <div className="card border-0 shadow-lg p-4 rounded-3" style={{ width: '100%', maxWidth: '420px' }}>
        <h3 className="text-center text-dark fw-bold mb-3">Login</h3>
        <form onSubmit={handleLogin}>
          <div className="mb-4">
            <label className="form-label fw-medium">Email ID</label>
            <input
              type="email"
              className="form-control"
              value={restaurantEmail}
              onChange={(e) => setRestaurantEmail(e.target.value)}
              required
              placeholder="Enter restaurant email"
              ref={restaurantEmailRef}
            />
          </div>

          <div className="mb-2 position-relative">
              <label className="form-label fw-medium">Password</label>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-control pe-5"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Enter password"
              />
              <i
                className={`bi ${showPassword ? 'bi-eye-slash' : 'bi-eye'}`}
                onClick={() => setShowPassword(!showPassword)}
                style={{
                  position: 'absolute',
                  right: '10px',
                  top: '70%',
                  transform: 'translateY(-50%)',
                  cursor: 'pointer',
                  fontSize: '1.2rem',
                  color: '#6c757d',
                }}
              ></i>
            </div>

          <div style={{height: '30px'}}>
            {errorMessage && (
              <div className="text-danger small mb-3 d-flex align-items-center">
                <i className="bi bi-exclamation-triangle-fill me-2"></i>
                {errorMessage}
              </div>
            )}

            {successMessage && (
              <div className="text-success small mb-3 d-flex align-items-center">
                <i className="bi bi-check-circle-fill me-2"></i>
                {successMessage}
              </div>
            )}
          </div>

          <button type="submit" className="btn btn-success w-100 mt-1 mb-3">
            Login
          </button>

          <div className="text-center">
            <Link to="/register" className="small text-decoration-none">
              New user? <strong>Register here</strong>
            </Link>
          </div>
        </form>
      </div>
    </div>
  );
}

export default Login;
