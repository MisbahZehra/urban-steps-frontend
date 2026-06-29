// ─── API Configuration ────────────────────────────────────────────────────────
const API_URL = "http://127.0.0.1:8000";

// ─── Storage Keys ─────────────────────────────────────────────────────────────
const STORAGE_KEYS = {
  users: 'urbansteps.users',
  currentUser: 'urbansteps.currentUser',
  remember: 'urbansteps.rememberUser',
  authToken: 'urbansteps.authToken',
};

// ─── Storage Helpers ──────────────────────────────────────────────────────────
function readJson(key, fallback) {
  try {
    const raw = localStorage.getItem(key) ?? sessionStorage.getItem(key);
    return raw ? JSON.parse(raw) : fallback;
  } catch {
    return fallback;
  }
}

function writeJson(key, value) {
  localStorage.setItem(key, JSON.stringify(value));
}

// ─── Token Helpers ────────────────────────────────────────────────────────────

export function saveAuthToken(token, remember = true) {
  // Always save to localStorage so token survives page navigation.
  // sessionStorage is wiped on new page loads (e.g. navigating to admin.html).
  localStorage.setItem(STORAGE_KEYS.authToken, token);

  if (!remember) {
    sessionStorage.setItem(STORAGE_KEYS.remember, '0');
  }
}

export function getAuthToken() {
  return (
    localStorage.getItem(STORAGE_KEYS.authToken) ||
    sessionStorage.getItem(STORAGE_KEYS.authToken) ||
    null
  );
}

export function clearAuthToken() {
  localStorage.removeItem(STORAGE_KEYS.authToken);
  sessionStorage.removeItem(STORAGE_KEYS.authToken);
  sessionStorage.removeItem(STORAGE_KEYS.remember);
}

// ─── Validation ───────────────────────────────────────────────────────────────
export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(email || '').trim());
}

export function isStrongPassword(password) {
  const value = String(password || '');
  return /(?=.*[a-z])(?=.*[A-Z])(?=.*\d)(?=.*[^A-Za-z0-9]).{8,}/.test(value);
}

export function validateLoginFields(values) {
  const errors = {};
  const email = String(values.email || '').trim();
  const password = String(values.password || '');

  if (!email) errors.email = 'Email is required.';
  else if (!isValidEmail(email)) errors.email = 'Please enter a valid email address.';

  if (!password) errors.password = 'Password is required.';

  return errors;
}

export function validateRegisterFields(values) {
  const errors = {};
  const fullName = String(values.fullName || '').trim();
  const email = String(values.email || '').trim();
  const phone = String(values.phone || '').trim();
  const password = String(values.password || '');
  const confirmPassword = String(values.confirmPassword || '');

  if (!fullName) errors.fullName = 'Full name is required.';
  if (!email) errors.email = 'Email is required.';
  else if (!isValidEmail(email)) errors.email = 'Please enter a valid email address.';
  if (!phone) errors.phone = 'Phone number is required.';
  if (!password) errors.password = 'Password is required.';
  else if (!isStrongPassword(password)) {
    errors.password =
      'Password must be at least 8 characters and include upper, lower, number, and symbol.';
  }
  if (!confirmPassword) errors.confirmPassword = 'Please confirm your password.';
  else if (password !== confirmPassword) errors.confirmPassword = 'Passwords do not match.';

  return errors;
}

// ─── Local Storage User Helpers ───────────────────────────────────────────────
export function getStoredUsers() {
  return readJson(STORAGE_KEYS.users, []);
}

export function saveStoredUsers(users) {
  writeJson(STORAGE_KEYS.users, users);
}

// ─── Session Helpers ──────────────────────────────────────────────────────────
export function setCurrentUser(user, remember = true) {
  if (!user) {
    clearCurrentUser();
    return;
  }

  const payload = {
    id: user.id,
    fullName: user.fullName ?? user.name,
    email: user.email,
    phone: user.phone ?? null,
    avatar: user.avatar ?? null,
    isAdmin: user.isAdmin ?? false,
    street: user.street ?? null,
    city: user.city ?? null,
    province: user.province ?? null,
    postal_code: user.postal_code ?? null,
  };

  // Always write to localStorage so getCurrentUser works after page navigation.
  localStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(payload));
  localStorage.setItem(STORAGE_KEYS.remember, remember ? '1' : '0');

  if (!remember) {
    // Also write to sessionStorage so it gets cleared when the browser tab closes.
    sessionStorage.setItem(STORAGE_KEYS.currentUser, JSON.stringify(payload));
    sessionStorage.setItem(STORAGE_KEYS.remember, '0');
  }
}

export function getCurrentUser() {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.currentUser)
             ?? sessionStorage.getItem(STORAGE_KEYS.currentUser);
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function clearCurrentUser() {
  localStorage.removeItem(STORAGE_KEYS.currentUser);
  sessionStorage.removeItem(STORAGE_KEYS.currentUser);
  localStorage.removeItem(STORAGE_KEYS.remember);
  sessionStorage.removeItem(STORAGE_KEYS.remember);
}

// ─── Send Register OTP ─────────────────────────────
export async function sendRegisterOtp(values) {
  try {
    const response = await fetch(`${API_URL}/send-register-otp`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        name: String(values.fullName || '').trim(),
        email: String(values.email || '').trim(),
        phone: String(values.phone || '').trim(),
        password: String(values.password || ''),
        street: String(values.street || '').trim() || null,
        city: String(values.city || '').trim() || null,
        province: String(values.province || '').trim() || null,
        postal_code: String(values.postal_code || '').trim() || null,
      })
    });
    const data = await response.json();
    if(!response.ok){
      return {
        ok:false,
        message:data.detail || "OTP sending failed"
      };
    }
    return {
      ok:true,
      message:data.message
    };
  } catch(err){
    console.error(err);
    return {
      ok:false,
      message:"Server error"
    };
  }
}

// ─── Verify Register OTP ─────────────────────────────
export async function verifyRegisterOtp(email, otp){
  try{
    const response = await fetch(
      `${API_URL}/verify-register-otp?email=${email}&otp=${otp}`,
      {
        method:"POST"
      }
    );
    const data = await response.json();
    if(!response.ok){
      return {
        ok:false,
        message:data.detail
      };
    }
    return {
      ok:true
    };
  }catch(err){
    return {
      ok:false,
      message:"Server error"
    };
  }
}
// ─── FastAPI — Register ───────────────────────────────────────────────────────
export async function registerUser(values) {
  const errors = validateRegisterFields(values);
  if (Object.keys(errors).length) {
    const firstError = Object.values(errors)[0];
    return { ok: false, message: firstError, errors };
  }

  try {
    const response = await fetch(`${API_URL}/signup`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        name: String(values.fullName || '').trim(),
        email: String(values.email || '').trim(),
        phone: String(values.phone || '').trim(),
        password: String(values.password || ''),
        street: String(values.street || '').trim() || null,
        city: String(values.city || '').trim() || null,
        province: String(values.province || '').trim() || null,
        postal_code: String(values.postal_code || '').trim() || null,
      }),
    });

    const data = await response.json();

    if (!response.ok) {
        return {
          ok: false,
          message: data.detail || 'Registration failed.'
        };
    }

    if (data.access_token) {
        saveAuthToken(
            data.access_token,
            values.remember ?? true
        );
    }

    const user = {
      id: data.id,

      fullName: data.name,

      email: data.email,

      phone: data.phone,

      street: data.street,

      city: data.city,

      province: data.province,

      postal_code: data.postal_code,

      avatar: data.avatar ?? null,

      isAdmin: data.is_admin ?? false,

      createdAt: data.created_at,
    };

    const users = getStoredUsers();
    if (!users.some((u) => u.email.toLowerCase() === user.email.toLowerCase())) {
      users.push({ ...user, password: '<<server>>' });
      saveStoredUsers(users);
    }

    setCurrentUser(user, values.remember ?? true);

    return { ok: true, user };
  } catch (err) {
    console.error('[registerUser]', err);
    return { ok: false, message: 'Network error. Please check your connection.' };
  }
}

// ─── FastAPI — Login ──────────────────────────────────────────────────────────
export async function loginUser(values) {
  const errors = validateLoginFields(values);
  if (Object.keys(errors).length) {
    const firstError = Object.values(errors)[0];
    return { ok: false, message: firstError, errors };
  }

  try {
    const response = await fetch(`${API_URL}/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        email: String(values.email || '').trim(),
        password: String(values.password || ''),
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      return { ok: false, message: data.detail || 'Incorrect email or password.' };
    }

    if (data.access_token) {
      saveAuthToken(data.access_token, values.remember ?? true);
    }

    const user = {
      id: data.id ?? data.user?.id ?? null,

      fullName: data.name ?? data.user?.name ?? data.user?.fullName ?? '',

      email: String(values.email || '').trim(),

      phone: data.phone ?? data.user?.phone ?? null,


      street: data.street ?? data.user?.street ?? null,

      city: data.city ?? data.user?.city ?? null,

      province: data.province ?? data.user?.province ?? null,

      postal_code: data.postal_code ?? data.user?.postal_code ?? null,


      avatar: data.avatar ?? data.user?.avatar ?? null,

      isAdmin: data.is_admin ?? false,
    };

    setCurrentUser(user, values.remember ?? true);

    return { ok: true, user, isAdmin: user.isAdmin };
  } catch (err) {
    console.error('[loginUser]', err);
    return { ok: false, message: 'Network error. Please check your connection.' };
  }
}

// ─── Logout ───────────────────────────────────────────────────────────────────
export function logoutUser() {
  clearCurrentUser();
  clearAuthToken();
}

// ─── Convenience Checks ───────────────────────────────────────────────────────
export function isLoggedIn() {
  return Boolean(getCurrentUser()) || Boolean(getAuthToken());
}

export function isAdminUser() {
  const user = getCurrentUser();
  return Boolean(user?.isAdmin);
}

export function getAuthSummary() {
  const user = getCurrentUser();
  return user ? { loggedIn: true, user } : { loggedIn: false, user: null };
}