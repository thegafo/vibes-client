// src/auth.ts -- Cognito Hosted UI minimal helper for browser usage
// Usage: import and call auth.getCurrentUser(), auth.login()

// ------- Configuration (inject from Terraform outputs or set constants here) -------
const REGION: string = "us-east-1"; // TODO: replace with Terraform output value
const USER_POOL_CLIENT_ID: string = "7aktmer3jc523eh1tglpbdo5tt"; // TODO: replace
const USER_POOL_DOMAIN: string = "vibes-0215f0eb"; // TODO: replace
const REDIRECT_URI: string = window.location.origin + window.location.pathname; // Current page
const SCOPE: string = "openid email profile";
const RESPONSE_TYPE: string = "token"; // Can be "id_token" or "token id_token" for implicit

const STORAGE_KEY: string = "cognito_id_token";
const STORAGE_USER_KEY: string = "cognito_userinfo";

interface DecodedToken {
  exp?: number;
  // Add other token claims here if known, e.g.:
  // email?: string;
  // sub?: string;
  [key: string]: any; // Allow other properties
}

interface CognitoUser extends DecodedToken {
  id_token: string;
}

function parseFragmentOrQueryParams(
  hashOrSearch: string
): Record<string, string> {
  // Parses URL fragment or query string (?a=b&c=d or #a=b&c=d)
  const params: Record<string, string> = {};
  hashOrSearch
    .replace(/[?#]/, "")
    .split("&")
    .forEach((pair) => {
      if (!pair) return;
      const [k, v] = pair.split("=");
      params[decodeURIComponent(k)] = decodeURIComponent(v || "");
    });
  return params;
}

function jwtDecode(token: string): DecodedToken | null {
  if (!token) return null;
  const payload = token.split(".")[1];
  if (!payload) return null;
  try {
    return JSON.parse(atob(payload.replace(/-/g, "+").replace(/_/g, "/")));
  } catch (e) {
    console.error("Failed to decode token payload:", e);
    return null;
  }
}

function isExpired(decodedToken: DecodedToken | null): boolean {
  if (!decodedToken || !decodedToken.exp) return true;
  // exp is in seconds since epoch
  return Date.now() / 1000 > decodedToken.exp - 60; // 1 minute fudge
}

function getIdToken(): string | null {
  // 1. Check hash (redirect from Cognito)
  if (window.location.hash.includes("id_token")) {
    const params = parseFragmentOrQueryParams(window.location.hash);
    if (params.id_token) {
      localStorage.setItem(STORAGE_KEY, params.id_token);
      // Also store user info (decode token) if wanted
      const user = jwtDecode(params.id_token);
      if (user) {
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
      }
      // Remove fragment from URL
      window.location.hash = "";
      return params.id_token;
    }
  }
  // 2. Check query string (optional)
  if (window.location.search.includes("id_token")) {
    const params = parseFragmentOrQueryParams(window.location.search);
    if (params.id_token) {
      localStorage.setItem(STORAGE_KEY, params.id_token);
      const user = jwtDecode(params.id_token);
      if (user) {
        localStorage.setItem(STORAGE_USER_KEY, JSON.stringify(user));
      }
      // Remove query params
      window.history.replaceState({}, document.title, window.location.pathname);
      return params.id_token;
    }
  }
  // 3. Check localStorage
  const token = localStorage.getItem(STORAGE_KEY);
  return token;
}

function getCurrentUser(): CognitoUser | null {
  const token = getIdToken();
  if (!token) return null;

  let user: DecodedToken | null = null;
  // Attempt to get user from localStorage first, if available and helps avoid re-decoding
  const storedUserJson = localStorage.getItem(STORAGE_USER_KEY);
  if (storedUserJson) {
    try {
      user = JSON.parse(storedUserJson);
    } catch (e) {
      console.error("Failed to parse stored user info:", e);
      // Potentially corrupted data, remove it
      localStorage.removeItem(STORAGE_USER_KEY);
    }
  }

  // If user not from storage or stored user's token doesn't match current id_token, decode current token
  // This check ensures user info is consistent with the current ID token
  // A simple check might be if the `sub` or `exp` of storedUser matches decoded current token.
  // For simplicity here, we'll re-decode if user wasn't readily available or to ensure freshness.
  if (!user) {
    // Or add more sophisticated checks if storedUser might be stale for current token.
    user = jwtDecode(token);
  }

  if (!user || isExpired(user)) {
    logout(); // This will clear tokens and redirect
    return null;
  }
  return { ...user, id_token: token } as CognitoUser;
}

function login(): void {
  const url =
    `https://${USER_POOL_DOMAIN}.auth.${REGION}.amazoncognito.com/oauth2/authorize?` +
    `response_type=${encodeURIComponent(RESPONSE_TYPE)}` +
    `&client_id=${encodeURIComponent(USER_POOL_CLIENT_ID)}` +
    `&redirect_uri=${encodeURIComponent(REDIRECT_URI)}` +
    `&scope=${encodeURIComponent(SCOPE)}`;
  window.location.href = url;
}

function logout(): void {
  localStorage.removeItem(STORAGE_KEY);
  localStorage.removeItem(STORAGE_USER_KEY);
  // Optionally: redirect to Cognito logout endpoint:
  const logoutUrl =
    `https://${USER_POOL_DOMAIN}.auth.${REGION}.amazoncognito.com/logout?` +
    `client_id=${encodeURIComponent(USER_POOL_CLIENT_ID)}` +
    `&logout_uri=${encodeURIComponent('https://vibes.gafo.tech')}`; // Consider making this redirect URI configurable
  window.location.href = logoutUrl;
}

// For ESM or require:
export { getCurrentUser, login, logout };

// To make functions available on the window object (like the original JS)
// you could uncomment the following, but it's generally not recommended for modules:
/*
if (typeof window !== 'undefined') {
  (window as any).auth = {
    getCurrentUser,
    login,
    logout
  };
}
*/
