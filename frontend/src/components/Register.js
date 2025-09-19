import React, { useState, useEffect, useRef} from 'react';
import { useNavigate, Link } from 'react-router-dom';
import { addRestro} from '../api/data.js';

function Register() {

  const [restaurantName, setRestaurantName] = useState('');
  const [restaurantEmail, setRestaurantEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [passwordError, setPasswordError] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const navigate = useNavigate();
  const restaurantNameRef = useRef(null);
  const restaurantEmailRef = useRef(null);
  const passwordRef = useRef(null);
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  useEffect(() => {
    restaurantNameRef.current?.focus();
  }, []);

  const validatePassword = (password) => {
    const minLength = 8;
    const maxLength = 16;

    let messages = [];
    let valid = true;
    let hasUpper = false;
    let hasLower = false;
    let hasDigit = false;
    let hasSpecial = false;
    const specialChars = "!@#$%^&*()-_+=<>?/";

    for (let i = 0; i < password.length; i++) {
      const char = password[i];
      if (char >= 'A' && char <= 'Z') hasUpper = true;
      else if (char >= 'a' && char <= 'z') hasLower = true;
      else if (char >= '0' && char <= '9') hasDigit = true;
      else if (specialChars.includes(char)) hasSpecial = true;
    }

     if (password.length < minLength || password.length > maxLength) {
      valid = false;
      messages.push("Password must be 8-16 characters long.");
    }
    if (!hasUpper) {
      valid = false;
      messages.push("Password must contain at least 1 uppercase letter.");
    }
    if (!hasLower) {
      valid = false;
      messages.push("Password must contain at least 1 lowercase letter.");
    }
    if (!hasDigit) {
      valid = false;
      messages.push("Password must contain at least 1 digit.");
    }
    if (!hasSpecial) {
      valid = false;
      messages.push("Password must contain at least 1 special character.");
    }

    return { valid, messages };
  };

  const handleRegister = async (e) => {
    e.preventDefault();
    setErrorMessage('');
    setSuccessMessage('');
    setPasswordError('');

    if (password !== confirmPassword) {
      setPasswordError('Passwords do not match.');
      setTimeout(() => setPasswordError(''), 3000);
      setPassword('');
      setConfirmPassword('');
      passwordRef.current?.focus();
      return;
    }

    const passwordValidation = validatePassword(password);
    if (!passwordValidation.valid) {
      setPasswordError(passwordValidation.messages.join('\n'));
      setTimeout(() => setPasswordError(''), 3000);
      setPassword('');
      setConfirmPassword('');
      passwordRef.current?.focus();
      return;
    }

    try {
      const userData = {
        name: restaurantName,
        email: restaurantEmail,
        password: password,
      };

      await addRestro(userData);
      setSuccessMessage('Registration successful! Redirecting to login page...');
      setTimeout(() => setSuccessMessage(''), 3000);
      setTimeout(() => navigate('/login'), 2000);
    }
    catch (error) {
      if (error.response?.status === 409) {
        setErrorMessage("Restaurant with this email already exists.");
        setTimeout(() => setErrorMessage(''), 3000);
        setRestaurantEmail('');
        setRestaurantName('');
        setPassword('');
        setConfirmPassword('');
        restaurantEmailRef.current?.focus();
      } else if (error.response?.status === 400) {
        setPasswordError("Invalid password.");
        setTimeout(() => setPasswordError(''), 3000);
        setRestaurantEmail('');
        setRestaurantName('');
        setPassword('');
        setConfirmPassword('');
      } else {
        console.error('Registration failed:', error);
        setErrorMessage('Unable to register restaurant. Please try again later.');
        setTimeout(() => setErrorMessage(''), 3000);
      }
    }
  };

  return (
    <>
      <div className="container d-flex align-items-center justify-content-center" style={{ minHeight: '90vh' }}>
        <div className="card border-0 shadow-lg p-4 rounded-3" style={{ width: '100%', maxWidth: '420px' }}>
          <h3 className="text-center text-dark fw-bold mb-3">Create Account</h3>
          <form onSubmit={handleRegister}>
            <div className="mb-4">
              <label className="form-label fw-medium">Restaurant Name</label>
              <input
                type="text"
                className="form-control"
                value={restaurantName}
                onChange={(e) => setRestaurantName(e.target.value)}
                required
                placeholder="Enter restaurant name"
                ref={restaurantNameRef}
              />
            </div>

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

            <div className="mb-4 position-relative">
              <label className="form-label fw-medium">Password</label>
              <input
                type={showPassword ? 'text' : 'password'}
                className="form-control pe-5"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                required
                placeholder="Enter password"
                ref={passwordRef}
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

            <div className="mb-2 position-relative">
              <label className="form-label fw-medium">Confirm Password</label>
              <input
                type={showConfirmPassword ? 'text' : 'password'}
                className="form-control pe-5"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                required
                placeholder="Confirm password"
              />
              <i
                className={`bi ${showConfirmPassword ? 'bi-eye-slash' : 'bi-eye'}`}
                onClick={() => setShowConfirmPassword(!showConfirmPassword)}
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
              Register
            </button>

            <div className="text-center">
              <Link to="/login" className="small text-decoration-none">
                Already have an account? <strong>Login</strong>
              </Link>
            </div>
          </form>
        </div>
      </div>

      {passwordError && (
        <div className="toast-message alert alert-danger">
          <ul>
            {passwordError.split('\n').map((err, index) => (
              <li key={index}>{err}</li>
            ))}
          </ul>
        </div>
      )}
    </>
  );
}

export default Register;
