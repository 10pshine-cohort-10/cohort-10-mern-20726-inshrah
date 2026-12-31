
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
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

  test('preserves email boundary validation and rejects very long invalid input', () => {
    renderAuthPage();

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'a@b.c' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'password123' },
    });

    expect(screen.getByLabelText('Email address')).toHaveValue('a@b.c');

    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'x'.repeat(100000) },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(screen.getByText('Enter a valid email address.')).toBeInTheDocument();
    expect(authenticate).not.toHaveBeenCalled();
  });

  test('preserves previously accepted dotted-domain email formats', () => {
    renderAuthPage();
    fireEvent.change(screen.getByLabelText('Email address'), {
      target: { value: 'a@..a' },
    });
    fireEvent.change(screen.getByLabelText('Password'), {
      target: { value: 'password123' },
    });
    fireEvent.click(screen.getByRole('button', { name: 'Sign in' }));

    expect(screen.queryByText('Enter a valid email address.')).not.toBeInTheDocument();
    expect(authenticate).toHaveBeenCalledWith('login', {
      email: 'a@..a',
      password: 'password123',
    });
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

  test('requires a signup confirmation password', async () => {
    const user = userEvent.setup()
    renderAuthPage('signup')

    await user.type(screen.getByLabelText('Your name'), 'Alex')
    await user.type(screen.getByLabelText('Email address'), 'alex@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(screen.getByText('Please confirm your password.')).toBeInTheDocument()
    expect(authenticate).not.toHaveBeenCalled()
  })

  test('rejects mismatched signup passwords', async () => {
    const user = userEvent.setup()
    renderAuthPage('signup')

    await user.type(screen.getByLabelText('Your name'), 'Alex')
    await user.type(screen.getByLabelText('Email address'), 'alex@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.type(screen.getByLabelText('Confirm password'), 'different123')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    expect(screen.getByText('Passwords do not match.')).toBeInTheDocument()
    expect(authenticate).not.toHaveBeenCalled()
  })

  test('submits matching signup passwords without sending the confirmation field', async () => {
    const user = userEvent.setup()
    authenticate.mockResolvedValue({
      token: 'signup-token',
      user: { name: 'Alex', email: 'alex@example.com' },
    })
    renderAuthPage('signup')

    await user.type(screen.getByLabelText('Your name'), 'Alex')
    await user.type(screen.getByLabelText('Email address'), 'alex@example.com')
    await user.type(screen.getByLabelText('Password'), 'password123')
    await user.type(screen.getByLabelText('Confirm password'), 'password123')
    await user.click(screen.getByRole('button', { name: 'Create account' }))

    await waitFor(() => {
      expect(authenticate).toHaveBeenCalledWith('signup', {
        name: 'Alex',
        email: 'alex@example.com',
        password: 'password123',
      })
    })
    expect(authenticate.mock.calls[0][1]).not.toHaveProperty('confirmPassword')
  })
});
