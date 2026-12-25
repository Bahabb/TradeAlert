import { describe, it, expect, vi, beforeEach } from "vitest";
import { createRemoteJWKSet, jwtVerify } from "jose";

vi.mock("jose", () => ({
  createRemoteJWKSet: vi.fn(),
  jwtVerify: vi.fn(),
}));

/**
 * Mirrors the Socket.IO authentication middleware in src/server.js.
 */
function createSocketAuthMiddleware(keycloakUrl, keycloakRealm) {
  return (socket, next) => {
    const token = socket.handshake.auth.token;
    if (!token) {
      return next(new Error("Authentication error, no token provided."));
    }

    const JWKS = createRemoteJWKSet(
      new URL(`${keycloakUrl}/realms/${keycloakRealm}/protocol/openid-connect/certs`)
    );
    jwtVerify(token, JWKS)
      .then(() => next())
      .catch((err) =>
        next(new Error("Authentication error, invalid token. " + err.message))
      );
  };
}

describe("Socket.IO authentication middleware", () => {
  const keycloakUrl = "http://localhost:8080";
  const keycloakRealm = "tradealert";
  const middleware = createSocketAuthMiddleware(keycloakUrl, keycloakRealm);

  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("rejects connection when no token is provided", () => {
    const socket = { handshake: { auth: {} } };
    const next = vi.fn();

    middleware(socket, next);

    expect(next).toHaveBeenCalledTimes(1);
    expect(next.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(next.mock.calls[0][0].message).toBe(
      "Authentication error, no token provided."
    );
    expect(jwtVerify).not.toHaveBeenCalled();
  });

  it("allows connection when token verification succeeds", async () => {
    const fakeJwks = vi.fn();
    createRemoteJWKSet.mockReturnValue(fakeJwks);
    jwtVerify.mockResolvedValue({ payload: { sub: "user-123" } });

    const socket = { handshake: { auth: { token: "valid-jwt-token" } } };
    const next = vi.fn();

    middleware(socket, next);

    await vi.waitFor(() => {
      expect(next).toHaveBeenCalledTimes(1);
    });

    expect(createRemoteJWKSet).toHaveBeenCalledWith(
      new URL(`${keycloakUrl}/realms/${keycloakRealm}/protocol/openid-connect/certs`)
    );
    expect(jwtVerify).toHaveBeenCalledWith("valid-jwt-token", fakeJwks);
    expect(next).toHaveBeenCalledWith();
  });

  it("rejects connection when token verification fails", async () => {
    const fakeJwks = vi.fn();
    createRemoteJWKSet.mockReturnValue(fakeJwks);
    jwtVerify.mockRejectedValue(new Error("signature verification failed"));

    const socket = { handshake: { auth: { token: "invalid-jwt-token" } } };
    const next = vi.fn();

    middleware(socket, next);

    await vi.waitFor(() => {
      expect(next).toHaveBeenCalledTimes(1);
    });

    expect(next.mock.calls[0][0]).toBeInstanceOf(Error);
    expect(next.mock.calls[0][0].message).toBe(
      "Authentication error, invalid token. signature verification failed"
    );
  });
});
