import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import '../css/account.css';

const Account = ({ onClose }) => {
  const [restroInfo, setRestroInfo] = useState(null);
  const [visible, setVisible] = useState(false);
  const navigate = useNavigate();

  useEffect(() => {
    const stored = localStorage.getItem('loggedInRestro');
    if (stored) {
      setRestroInfo(JSON.parse(stored));
    }

    setTimeout(() => setVisible(true), 10);

    const handleEsc = (e) => {
      if (e.key === 'Escape') {
        handleClose();
      }
    };
    
    document.addEventListener('keydown', handleEsc);

    return () => {
      document.removeEventListener('keydown', handleEsc);
    };
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleClose = () => {
    document.activeElement?.blur();
    setVisible(false);
    setTimeout(() => {
      onClose();
    }, 300);
  };

  const handleLogout = () => {
    localStorage.removeItem('loggedInRestro');
    setRestroInfo(null);
    handleClose();
    window.dispatchEvent(new Event("authChanged"));
  };

  const handleLogin = () => {
    handleClose();
    navigate('/login');
  };

  const handleRegister = () => {
    handleClose();
    navigate('/register');
  };

  return (
    <>
      <div className={`profile-sidebar ${visible ? 'show' : ''}`}>
        <div className="profile-header border-bottom p-3 d-flex justify-content-between align-items-center">
          <h5 className="mb-0 fw-bold">Account</h5>
          <button className="btn-close" onClick={handleClose}></button>
        </div>

        <div className="profile-body d-flex flex-column justify-content-between h-100 p-4">
          <div>
            {restroInfo ? (
              <>
                <div className="text-center mb-4">
                  <i className="bi bi-shop display-4 text-success"></i>
                  <h6 className="mt-2">{restroInfo.name}</h6>
                  <span className="badge bg-success">Logged In</span>
                </div>
              </>
            ) : (
              <>
                <div className="text-center mb-4">
                  <i className="bi bi-person-circle display-4 text-secondary"></i>
                  <h6 className="mt-2">Guest User</h6>
                  <span className="badge bg-secondary">Not Logged In</span>
                </div>
              </>
            )}
          </div>
          {restroInfo ? (
            <div className="d-grid gap-2 my-3">
              <button className="btn btn-outline-danger" onClick={handleLogout}>
                <i className="bi bi-box-arrow-right me-2"></i> Logout
              </button>
            </div>
          ) : (
            <div className="d-grid gap-2 my-3">
              <button className="btn btn-primary" onClick={handleLogin}>
                <i className="bi bi-box-arrow-in-right me-2"></i> Login
              </button>
              <button className="btn btn-outline-secondary" onClick={handleRegister}>
                <i className="bi bi-pencil-square me-2"></i> Register
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="sidebar-backdrop" onClick={handleClose}></div>
    </>
  );
};

export default Account;
