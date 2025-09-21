import React, { useState } from 'react';
import { signInWithEmailAndPassword, updateProfile } from 'firebase/auth';
import { auth } from '../firebase';
import { Link } from 'react-router-dom';

const Login = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [displayName, setDisplayName] = useState('');
  const [needsProfileUpdate, setNeedsProfileUpdate] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    try {
      const userCredential = await signInWithEmailAndPassword(auth, email, password);
      if (userCredential.user && !userCredential.user.displayName) {
        setNeedsProfileUpdate(true);
      }
    } catch (err) {
      setError('Failed to log in');
    }
  };

  const handleUpdateDisplayName = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    if (!displayName) {
      setError('Please enter a display name.');
      return;
    }
    try {
      const user = auth.currentUser;
      if (user) {
        await updateProfile(user, { displayName });
      }
    } catch (err) {
      setError('Failed to update display name.');
    }
  };

  if (needsProfileUpdate) {
    return (
      <div>
        <h2>Update Display Name</h2>
        <form onSubmit={handleUpdateDisplayName}>
          <input
            type="text"
            placeholder="Display Name"
            value={displayName}
            onChange={(e) => setDisplayName(e.target.value)}
          />
          <button type="submit">Update</button>
          {error && <p>{error}</p>}
        </form>
      </div>
    );
  }

  return (
    <div>
      <h2>Login</h2>
      <form onSubmit={handleLogin}>
        <input
          type="email"
          placeholder="Email"
          value={email}
          onChange={(e) => setEmail(e.target.value)}
        />
        <input
          type="password"
          placeholder="Password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
        />
        <button type="submit">Login</button>
        {error && <p>{error}</p>}
      </form>
      <p>Don't have an account? <Link to="/signup">Sign Up</Link></p>
    </div>
  );
};

export default Login;
