
import { render, screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { MemoryRouter, Routes, Route, useLocation } from 'react-router-dom';
import AuthPage from '../pages/AuthPage';
import { authenticate } from '../services/authService';

jest.mock('../services/authService', () => ({
  authenticate: jest.fn(),
}));

function LocationDisplay() {
  const location = useLocation();
  return <div>Current route: {location.pathname}</div>;
}

function renderAuthPage(mode = 'login') {
  return render(
    <MemoryRouter initialEntries={[`/${mode}`]}>
      <Routes>
        <Route path="/login" element={<AuthPage mode="login" />} />
        <Route path="/signup" element={<AuthPage mode="signup" />} />
        <Route path="/dashboard" element={<LocationDisplay />} />
      </Routes>
    </MemoryRouter>
  );
}

describe('Authentication', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    localStorage.clear();
  });

  test('shows validation errors when login fields are empty', async () => {
    const user = userEvent.setup();

    renderAuthPage();

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(screen.getByText('Please enter your email address.')).toBeInTheDocument();
    expect(screen.getByText('Please enter your password.')).toBeInTheDocument();

    expect(authenticate).not.toHaveBeenCalled();
  });

  test('validates an invalid email address', async () => {
    const user = userEvent.setup();

    renderAuthPage();

    await user.type(screen.getByLabelText('Email address'), 'invalid-email');
    await user.type(screen.getByLabelText('Password'), 'password123');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument();
    expect(authenticate).not.toHaveBeenCalled();
  });

  test('logs in successfully and navigates to dashboard', async () => {
    const user = userEvent.setup();

    authenticate.mockResolvedValue({
      token: 'test-token',
      user: { name: 'Alex', email: 'alex@example.com' },
    });

    renderAuthPage();

    await user.type(screen.getByLabelText('Email address'), 'alex@example.com');
    await user.type(screen.getByLabelText('Password'), 'password123');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    await waitFor(() => {
      expect(screen.getByText('Current route: /dashboard')).toBeInTheDocument();
    });

    expect(localStorage.getItem('notes-auth-token')).toBe('test-token');
    expect(JSON.parse(localStorage.getItem('notes-auth-user'))).toEqual({
      name: 'Alex',
      email: 'alex@example.com',
    });
  });

  test('displays an API error when login fails', async () => {
    const user = userEvent.setup();

    authenticate.mockRejectedValue({
      response: {
        data: { message: 'Invalid credentials.' },
      },
    });

    renderAuthPage();

    await user.type(screen.getByLabelText('Email address'), 'alex@example.com');
    await user.type(screen.getByLabelText('Password'), 'wrongpassword');

    await user.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(await screen.findByRole('alert')).toHaveTextContent('Invalid credentials.');
  });

  test('validates signup name and password length', async () => {
    const user = userEvent.setup();

    renderAuthPage('signup');

    await user.type(screen.getByLabelText('Email address'), 'alex@example.com');
    await user.type(screen.getByLabelText('Password'), 'short');

    await user.click(screen.getByRole('button', { name: 'Create account' }));

    expect(screen.getByText('Please enter your name.')).toBeInTheDocument();
    expect(screen.getByText('Use at least 8 characters.', {
      selector: '.field-error',
    })).toBeInTheDocument();
    expect(authenticate).not.toHaveBeenCalled();
  });
});
