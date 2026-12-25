import { createSlice, createAsyncThunk } from '@reduxjs/toolkit';
import api, { setAccessToken } from '../../services/api.js';
import { getErrorMessage } from '../../utils/formatters.js';

// Non-sensitive markers to keep login across F5 refresh while signing out when the tab closes.
const TAB_SESSION_KEY = 'hh_tab_active';
const HAD_SESSION_KEY = 'hh_had_session';

const markTabSignedIn = () => {
  if (typeof window === 'undefined') return;
  window.sessionStorage.setItem(TAB_SESSION_KEY, '1');
  window.localStorage.setItem(HAD_SESSION_KEY, '1');
};

const clearTabMarkers = () => {
  if (typeof window === 'undefined') return;
  window.sessionStorage.removeItem(TAB_SESSION_KEY);
  window.localStorage.removeItem(HAD_SESSION_KEY);
};

export const fetchCurrentUser = createAsyncThunk('auth/fetchMe', async (_, { rejectWithValue }) => {
  if (typeof window !== 'undefined') {
    const tabActive = window.sessionStorage.getItem(TAB_SESSION_KEY) === '1';
    if (!tabActive) {
      // Tab was closed (or this is a brand-new tab/visitor): revoke any leftover session without blocking paint
      if (window.localStorage.getItem(HAD_SESSION_KEY) === '1') {
        clearTabMarkers();
        api.post('/auth/logout').catch(() => {});
      }
      setAccessToken(null);
      return rejectWithValue(null);
    }
  }

  try {
    const res = await api.get('/auth/me');
    return res.data.data;
  } catch (err) {
    clearTabMarkers();
    return rejectWithValue(err.response?.status === 401 ? null : getErrorMessage(err));
  }
});

export const loginThunk = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const res = await api.post('/auth/login', credentials);
    if (res.data.data?.accessToken) {
      setAccessToken(res.data.data.accessToken);
    }
    markTabSignedIn();
    return res.data.data.user;
  } catch (err) {
    return rejectWithValue(getErrorMessage(err));
  }
});

export const registerThunk = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    const res = await api.post('/auth/register', payload);
    if (res.data.data?.accessToken) {
      setAccessToken(res.data.data.accessToken);
    }
    markTabSignedIn();
    return res.data.data.user;
  } catch (err) {
    return rejectWithValue(getErrorMessage(err));
  }
});

export const logoutThunk = createAsyncThunk('auth/logout', async () => {
  try {
    await api.post('/auth/logout');
  } catch {
    // Ignore logout errors
  } finally {
    clearTabMarkers();
    setAccessToken(null);
  }
});

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: null,
    isAuthenticated: false,
    initialized: false,
    loading: false,
    error: null,
  },
  reducers: {
    setUser(state, action) {
      state.user = action.payload;
      state.isAuthenticated = Boolean(action.payload);
      state.initialized = true;
      if (action.payload) markTabSignedIn();
      else clearTabMarkers();
    },
    clearAuthError(state) {
      state.error = null;
    },
    forceLogout(state) {
      state.user = null;
      state.isAuthenticated = false;
      state.initialized = true;
      clearTabMarkers();
      setAccessToken(null);
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(fetchCurrentUser.pending, (state) => {
        state.loading = true;
      })
      .addCase(fetchCurrentUser.fulfilled, (state, action) => {
        state.user = action.payload;
        state.isAuthenticated = Boolean(action.payload);
        state.initialized = true;
        state.loading = false;
      })
      .addCase(fetchCurrentUser.rejected, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.initialized = true;
        state.loading = false;
      })
      .addCase(loginThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(loginThunk.fulfilled, (state, action) => {
        state.user = action.payload;
        state.isAuthenticated = true;
        state.initialized = true;
        state.loading = false;
      })
      .addCase(loginThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(registerThunk.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(registerThunk.fulfilled, (state, action) => {
        state.user = action.payload;
        state.isAuthenticated = true;
        state.initialized = true;
        state.loading = false;
      })
      .addCase(registerThunk.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload;
      })
      .addCase(logoutThunk.fulfilled, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.initialized = true;
        state.loading = false;
      });
  },
});

export const { setUser, clearAuthError, forceLogout } = authSlice.actions;
export default authSlice.reducer;
