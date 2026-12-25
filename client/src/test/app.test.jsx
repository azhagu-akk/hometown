import { describe, it, expect, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Provider } from 'react-redux';
import { MemoryRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { configureStore } from '@reduxjs/toolkit';
import authReducer from '../store/slices/authSlice.js';
import uiReducer from '../store/slices/uiSlice.js';
import notificationReducer from '../store/slices/notificationSlice.js';
import LoginPage from '../pages/auth/LoginPage.jsx';
import CommunityCard from '../components/cards/CommunityCard.jsx';
import EventCard from '../components/cards/EventCard.jsx';
import { ConfirmModal, EmptyState, Pagination, Tooltip } from '../components/common/UI.jsx';
import FloatingActions from '../components/common/FloatingActions.jsx';
import { CustomSelect, PasswordInput, ToggleSwitch } from '../components/common/Controls.jsx';

function renderWithProviders(ui, preloadedState = {}) {
  const store = configureStore({
    reducer: { auth: authReducer, ui: uiReducer, notifications: notificationReducer },
    preloadedState,
  });
  const queryClient = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <Provider store={store}>
      <QueryClientProvider client={queryClient}>
        <MemoryRouter>{ui}</MemoryRouter>
      </QueryClientProvider>
    </Provider>
  );
}

describe('Hometown Hub Frontend Components', () => {
  it('renders login form with email, password, and submit button', () => {
    renderWithProviders(<LoginPage />);
    expect(screen.getByPlaceholderText('you@example.com')).toBeInTheDocument();
    expect(screen.getByPlaceholderText('••••••••')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /sign in/i })).toBeInTheDocument();
  });

  it('renders CommunityCard with location and member count', () => {
    renderWithProviders(
      <CommunityCard
        community={{
          _id: '1',
          name: 'Kothaluthu Village Community',
          slug: 'kothaluthu-village-community',
          type: 'VILLAGE',
          locationName: 'Kothaluthu',
          district: 'Theni',
          state: 'Tamil Nadu',
          description: 'Warm village community hub.',
          visibility: 'PUBLIC',
          memberCount: 42,
          postCount: 12,
          isFeatured: true,
        }}
      />
    );
    expect(screen.getByText('Kothaluthu Village Community')).toBeInTheDocument();
    expect(screen.getByText(/42 members/i)).toBeInTheDocument();
    expect(screen.getByText('Featured')).toBeInTheDocument();
  });

  it('renders EventCard with capacity indicator', () => {
    renderWithProviders(
      <EventCard
        event={{
          _id: 'ev1',
          title: 'Pongal Cultural Festival',
          category: 'Cultural Festival',
          venue: 'Panchayat Grounds',
          city: 'Kothaluthu',
          eventDate: new Date().toISOString(),
          startTime: '05:00 PM',
          participantCount: 8,
          maxParticipants: 10,
          status: 'UPCOMING',
        }}
      />
    );
    expect(screen.getByText('Pongal Cultural Festival')).toBeInTheDocument();
    expect(screen.getByText('2 spots left')).toBeInTheDocument();
  });

  it('renders EmptyState title and description', () => {
    renderWithProviders(<EmptyState title="No items" description="Nothing to show yet" />);
    expect(screen.getByText('No items')).toBeInTheDocument();
    expect(screen.getByText('Nothing to show yet')).toBeInTheDocument();
  });

  it('toggles password visibility via eye icon button', async () => {
    const user = userEvent.setup();
    renderWithProviders(<PasswordInput placeholder="Enter secret" />);
    const input = screen.getByPlaceholderText('Enter secret');
    expect(input).toHaveAttribute('type', 'password');
    await user.click(screen.getByRole('button', { name: /show password/i }));
    expect(input).toHaveAttribute('type', 'text');
    await user.click(screen.getByRole('button', { name: /hide password/i }));
    expect(input).toHaveAttribute('type', 'password');
  });

  it('selects an option using CustomSelect dropdown', async () => {
    const user = userEvent.setup();
    const handleChange = vi.fn();
    renderWithProviders(
      <CustomSelect
        value="CITY"
        onChange={handleChange}
        options={[
          { value: 'VILLAGE', label: 'Village' },
          { value: 'CITY', label: 'City' },
        ]}
      />
    );
    await user.click(screen.getByRole('button', { name: /city/i }));
    await user.click(screen.getByRole('option', { name: /village/i }));
    expect(handleChange).toHaveBeenCalledWith('VILLAGE');
  });

  it('toggles ToggleSwitch and confirms ConfirmModal action', async () => {
    const user = userEvent.setup();
    const onToggle = vi.fn();
    const onConfirm = vi.fn();
    renderWithProviders(
      <>
        <ToggleSwitch label="Email alerts" checked={false} onChange={onToggle} />
        <ConfirmModal open title="Sign out?" confirmLabel="Sign Out" onClose={vi.fn()} onConfirm={onConfirm} />
      </>
    );
    await user.click(screen.getByRole('switch'));
    expect(onToggle).toHaveBeenCalledWith(true);
    await user.click(screen.getByRole('button', { name: 'Sign Out' }));
    expect(onConfirm).toHaveBeenCalledTimes(1);
  });

  it('renders numbered Pagination with 50-item range summary', async () => {
    const user = userEvent.setup();
    const onPageChange = vi.fn();
    renderWithProviders(
      <Pagination
        meta={{ page: 1, limit: 50, total: 130, totalPages: 3 }}
        onPageChange={onPageChange}
      />
    );
    expect(screen.getByText(/130/)).toBeInTheDocument();
    expect(screen.getByText(/50 per page/i)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: '2' }));
    expect(onPageChange).toHaveBeenCalledWith(2);
  });

  it('renders Tooltip and global FloatingActions dock for authenticated users', () => {
    renderWithProviders(
      <>
        <Tooltip content="Helpful action hint">
          <button type="button">Action</button>
        </Tooltip>
        <FloatingActions />
      </>,
      { auth: { user: { _id: 'u1', fullName: 'Test', role: 'USER' }, isAuthenticated: true, initialized: true, loading: false, error: null } }
    );
    expect(screen.getByText('Helpful action hint')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /notifications/i })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /toggle color theme/i })).toBeInTheDocument();
  });

  it('hides the notification icon in FloatingActions before login', () => {
    renderWithProviders(<FloatingActions />, {
      auth: { user: null, isAuthenticated: false, initialized: true, loading: false, error: null },
    });
    expect(screen.queryByRole('button', { name: /notifications/i })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: /toggle color theme/i })).toBeInTheDocument();
  });
});
