import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import '../css/homepage.css';

const HomePage = () => {
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const checkLogin = () => {
      setIsLoggedIn(!!localStorage.getItem('loggedInRestro'));
    };

    checkLogin();

    window.addEventListener('authChanged', checkLogin);

    return () => {
      window.removeEventListener('authChanged', checkLogin);
    };
  }, []);

  return (
    <div className="homepage">
      <section className="hero-section d-flex align-items-center justify-content-center text-center position-relative m-0 p-0">
        <div className="hero-overlay position-absolute top-0 start-0 w-100 h-100"></div>
        <div className="text-white position-relative">
          <h1 className="display-3 fw-bold text-white text-shadow">Welcome to SmartRestro</h1>
          <p className="lead text-light">Your AI-powered Restaurant Manager</p>
          <div className="mt-4">
            {isLoggedIn ? (
              <>
                <Link to="/menu" className="btn btn-success btn-lg m-2">Explore Menu</Link>
                <Link to="/pantry" className="btn btn-warning btn-lg m-2">Check Pantry</Link>
              </>
            ) : (
              <>
                <Link to="/register" className="btn btn-light btn-lg m-2">Get Started</Link>
                <Link to="/login" className="btn btn-outline-light btn-lg m-2">Login</Link>
              </>
            )}
          </div>
        </div>
      </section>

      <section className="about-section container py-5">
        <div className="row align-items-center">
          <div className="col-md-6">
            <h2 className="fw-bold">About SmartRestro</h2>
            <p>SmartRestro is your all-in-one platform to manage pantry, forecast grocery needs, optimize menu prices, and analyze trends – powered by AI.</p>
          </div>
          <div className="col-md-6">
            <div className="about-image"></div>
          </div>
        </div>
      </section>

      <section className="features-section bg-light py-5">
        <div className="container">
          <h2 className="text-center fw-bold mb-4">Key Features</h2>
          <div className="row text-center">
            <div className="col-md-4 mb-3">
              <div className="feature-card p-4 bg-white rounded">
                <h3>🔮 AI Forecast</h3>
                <p>Predict your next grocery list from order trends and minimize waste.</p>
              </div>
            </div>
            <div className="col-md-4 mb-3">
              <div className="feature-card p-4 bg-white rounded">
                <h3>📦 Pantry Live</h3>
                <p>Live pantry tracking and instant low-stock notifications for better inventory control.</p>
              </div>
            </div>
            <div className="col-md-4 mb-3">
              <div className="feature-card p-4 bg-white rounded">
                <h3>💸 Menu Optimizer</h3>
                <p>Know your best sellers, set dynamic pricing, and optimize your restaurant's profits.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="how-it-works bg-white py-5">
        <div className="container text-center">
          <h2 className="fw-bold mb-4">How It Works</h2>
          <div className="row">
            <div className="col-md-4">
              <h4>1️⃣ Register Your Restaurant</h4>
              <p>Sign up and get started in minutes. It’s simple, fast, and free.</p>
            </div>
            <div className="col-md-4">
              <h4>2️⃣ Add Menu & Ingredients</h4>
              <p>Set up your menu and pantry once — SmartRestro handles the rest.</p>
            </div>
            <div className="col-md-4">
              <h4>3️⃣ Let AI Handle the Smart Stuff</h4>
              <p>Track stock, forecast groceries, and boost profits — automatically.</p>
            </div>
          </div>
        </div>
      </section>

      <section className="testimonials-section bg-light py-5">
        <div className="container text-center">
          <h2 className="fw-bold mb-4">What Restaurant Owners Say</h2>
          <div className="row">
            <div className="col-md-4 mb-3">
              <blockquote className="blockquote">
                <p>"SmartRestro cut our food wastage by 40%. Brilliant tool!"</p>
                <footer className="blockquote-footer">Priya Nair, Mumbai</footer>
              </blockquote>
            </div>
            <div className="col-md-4 mb-3">
              <blockquote className="blockquote">
                <p>"We love the real-time pantry tracking. It's a game-changer."</p>
                <footer className="blockquote-footer">Rahul Mehta, Delhi</footer>
              </blockquote>
            </div>
            <div className="col-md-4 mb-3">
              <blockquote className="blockquote">
                <p>"Menu insights helped us boost our profits by 25%."</p>
                <footer className="blockquote-footer">Anjali Sharma, Bangalore</footer>
              </blockquote>
            </div>
          </div>
        </div>
      </section>

      <section className="contact-section container text-center py-5">
        <h2 className="fw-bold">Have Questions?</h2>
        <p>Contact us at <a href="mailto:support@smartrestro.ai">support@smartrestro.ai</a></p>
      </section>

      <footer className="footer bg-dark text-white text-center py-3">
        <p className="mb-0">© 2025 SmartRestro. Smarter Restaurant Management.</p>
      </footer>
    </div>
  );
};

export default HomePage;
