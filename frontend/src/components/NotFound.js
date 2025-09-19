import React from 'react';
import { Link } from 'react-router-dom';
import '../css/notfound.css';

const NotFound = () => {
  return (
    <div className="notfound-fullscreen">
      <div className="text-center">
        <i className="bi bi-exclamation-triangle-fill text-warning display-1 mb-4"></i>
        <h1 className="display-4 fw-bold text-dark">404 - Page Not Found</h1>
        <p className="lead text-secondary mb-4">
          Sorry, the page you're looking for doesn't exist or has been moved.
        </p>
        <Link to="/" className="btn btn-success btn-lg">
          <i className="bi bi-house-door me-2"></i>Back to Home
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
