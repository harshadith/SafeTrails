import React from 'react';
import { Link } from 'react-router-dom';

const HomePage: React.FC = () => {
  return (
    <div style={{ textAlign: 'center', marginTop: '50px' }}>
      <h1>Welcome to the Tourist Safety Portal</h1>
      <p>Please select your dashboard view:</p>
      <div style={{ marginTop: '20px' }}>
        <Link to="/admin">
          <button style={{ marginRight: '10px', padding: '10px 20px' }}>
            Admin Dashboard
          </button>
        </Link>
        <Link to="/user">
          <button style={{ padding: '10px 20px' }}>
            User Dashboard
          </button>
        </Link>
      </div>
    </div>
  );
};

export default HomePage;
