import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, waitFor, fireEvent } from '@testing-library/react';
import { AuthProvider } from './AuthContext';
import { SocketProvider } from './SocketContext';
import { LogoutButton } from '../components/LogoutButton';

const mockKeycloak = vi.hoisted(() => ({
  init: vi.fn(),
  logout: vi.fn(),
  token: 'mock-jwt-token',
}));

const mockSocket = vi.hoisted(() => ({
  auth: {} as Record<string, unknown>,
  connect: vi.fn(),
  disconnect: vi.fn(),
  on: vi.fn(),
  off: vi.fn(),
}));

vi.mock('../keycloak.ts', () => ({
  default: mockKeycloak,
}));

vi.mock('../socket.ts', () => ({
  default: mockSocket,
}));

describe('Authentication integration (AuthProvider + SocketProvider + LogoutButton)', () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockSocket.auth = {};
    mockKeycloak.token = 'mock-jwt-token';
  });

  it('shows loading state while Keycloak initializes, then connects socket with token and allows logout', async () => {
    let resolveInit!: (authenticated: boolean) => void;
    mockKeycloak.init.mockReturnValue(
      new Promise<boolean>((resolve) => {
        resolveInit = resolve;
      })
    );

    const { unmount } = render(
      <AuthProvider>
        <SocketProvider>
          <LogoutButton />
        </SocketProvider>
      </AuthProvider>
    );

    expect(screen.getByText('Loading...')).toBeInTheDocument();
    expect(mockSocket.connect).not.toHaveBeenCalled();

    resolveInit(true);

    await waitFor(() => {
      expect(screen.getByRole('button', { name: 'Log out' })).toBeInTheDocument();
      expect(mockSocket.connect).toHaveBeenCalledTimes(1);
    });

    expect(mockKeycloak.init).toHaveBeenCalledWith({
      onLoad: 'login-required',
      pkceMethod: 'S256',
    });
    expect(mockSocket.auth).toEqual({ token: 'mock-jwt-token' });

    fireEvent.click(screen.getByRole('button', { name: 'Log out' }));
    expect(mockKeycloak.logout).toHaveBeenCalledWith({
      redirectUri: window.location.origin,
    });

    unmount();
    expect(mockSocket.disconnect).toHaveBeenCalledTimes(1);
  });

  it('renders unauthenticated state and does not connect socket when Keycloak returns false', async () => {
    mockKeycloak.init.mockResolvedValue(false);

    render(
      <AuthProvider>
        <SocketProvider>
          <LogoutButton />
        </SocketProvider>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Not authenticated')).toBeInTheDocument();
    });

    expect(mockSocket.connect).not.toHaveBeenCalled();
  });

  it('renders unauthenticated state and does not connect socket when Keycloak init rejects', async () => {
    const consoleErrorSpy = vi.spyOn(console, 'error').mockImplementation(() => {});
    mockKeycloak.init.mockRejectedValue(new Error('Keycloak unreachable'));

    render(
      <AuthProvider>
        <SocketProvider>
          <LogoutButton />
        </SocketProvider>
      </AuthProvider>
    );

    await waitFor(() => {
      expect(screen.getByText('Not authenticated')).toBeInTheDocument();
    });

    expect(mockSocket.connect).not.toHaveBeenCalled();
    consoleErrorSpy.mockRestore();
  });
});
