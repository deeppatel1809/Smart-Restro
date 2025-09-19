import 'bootstrap/dist/css/bootstrap.min.css';
import 'bootstrap-icons/font/bootstrap-icons.css';
import 'bootstrap/dist/js/bootstrap.bundle.min.js';
import { React, useEffect, useState} from 'react';
import { BrowserRouter as Router, Routes, Route, Link } from 'react-router-dom';
import ProtectedRoute from './components/ProtectedRoute';
import HomePage from './components/HomePage';
import Menu from './components/Menu';
import Orders from './components/Orders';
import Pantry from './components/Pantry';
import Grocery from './components/Grocery';
import Plot from './components/Plot';
import Insights from './components/Insights';
import Notifications from './components/Notifications';
import Account  from './components/Account';
import Login from './components/Login';
import Register from './components/Register';
import NotFound from './components/NotFound';

function App() {

  const [showAccountSidebar, setShowAccountSidebar] = useState(false);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const checkAuth = () => {
      setIsAuthenticated(!!localStorage.getItem("loggedInRestro"));
    };
    
    checkAuth();

    window.addEventListener("authChanged", checkAuth);

    return () => {
      window.removeEventListener("authChanged", checkAuth);
    };
  }, []);

  return (
    <Router>
      <nav className="navbar navbar-expand-lg sticky-top border-bottom border-1 border-dark bg-white">
        <div className="container-fluid">
          <button className="navbar-toggler" type="button" data-bs-toggle="collapse" data-bs-target="#navbarNav">
            <span className="navbar-toggler-icon"></span>
          </button>
          <div className="collapse navbar-collapse" id="navbarNav">
            <ul className="navbar-nav">
              <li className="nav-item">
                <Link className="navbar-brand" to="/">SmartRestro</Link>
              </li>
            </ul>
            {isAuthenticated && (
              <>
                <ul className="navbar-nav">
                  <li className="nav-item">
                    <Link className="nav-link" to="/menu">Menu</Link>
                  </li>
                  <li className="nav-item">
                    <Link className="nav-link" to="/orders">Orders</Link>
                  </li>
                  <li className="nav-item">
                    <Link className="nav-link" to="/pantry">Pantry</Link>
                  </li>
                  <li className="nav-item">
                    <Link className="nav-link" to="/grocery">Grocery</Link>
                  </li>
                  <li className="nav-item">
                    <Link className="nav-link" to="/plot">Plot</Link>
                  </li>
                  <li className="nav-item">
                    <Link className="nav-link" to="/insights">Insights</Link>
                  </li>
                </ul>
              </>
            )}
            <ul className="navbar-nav ms-auto">
              {isAuthenticated && (
                <li className="nav-item me-2">
                  <Link className="nav-link" to="/notifications">
                    <i className="bi bi-bell"></i>
                  </Link>
                </li>
              )}
              <li className="nav-item">
                <button className="btn nav-link" onClick={() => setShowAccountSidebar(true)}>
                  Account
                </button>
              </li>
            </ul>
          </div>
        </div>
      </nav>
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/menu" element={
          <ProtectedRoute><Menu /></ProtectedRoute>
        } />
        <Route path="/orders" element={
          <ProtectedRoute><Orders /></ProtectedRoute>
        } />
        <Route path="/pantry" element={
          <ProtectedRoute><Pantry /></ProtectedRoute>
        } />
        <Route path="/grocery" element={
          <ProtectedRoute><Grocery /></ProtectedRoute>
        } />
        <Route path="/plot" element={
          <ProtectedRoute><Plot /></ProtectedRoute>
        } />
        <Route path="/notifications" element={
          <ProtectedRoute><Notifications /></ProtectedRoute>
        } />
        <Route path="/insights" element={
          <ProtectedRoute><Insights /></ProtectedRoute>
        } />
        <Route path="/login" element={<Login />} />
        <Route path="/register" element={<Register />} />
        <Route path="*" element={<NotFound />} />
      </Routes>
      {showAccountSidebar && <Account onClose={() => setShowAccountSidebar(false)} />}
    </Router>
  );
}

export default App;
