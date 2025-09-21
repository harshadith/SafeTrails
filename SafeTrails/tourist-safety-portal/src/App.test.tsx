import React from 'react';
import { render, screen } from '@testing-library/react';
import App from './App';

test('renders login page for logged out users', async () => {
  render(<App />);
  const loginButton = await screen.findByRole('button', { name: /login/i });
  expect(loginButton).toBeInTheDocument();
});
