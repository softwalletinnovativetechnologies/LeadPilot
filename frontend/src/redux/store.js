import { configureStore, createSlice } from '@reduxjs/toolkit';
import api from '../services/api';

const authSlice = createSlice({
  name: 'auth',
  initialState: {
    user: JSON.parse(localStorage.getItem('leadpilot_user')) || null,
    organization: JSON.parse(localStorage.getItem('leadpilot_org')) || null,
    token: localStorage.getItem('leadpilot_token') || null,
    refreshToken: localStorage.getItem('leadpilot_refresh') || null,
    isAuthenticated: !!localStorage.getItem('leadpilot_token'),
    loading: false,
    error: null,
    resetTokenParam: null
  },
  reducers: {
    setCredentials: (state, action) => {
      state.user = action.payload.user;
      state.organization = action.payload.organization || null;
      state.token = action.payload.accessToken || action.payload.token;
      state.refreshToken = action.payload.refreshToken || null;
      state.isAuthenticated = true;
      state.error = null;
      localStorage.setItem('leadpilot_token', state.token);
      if (action.payload.refreshToken) localStorage.setItem('leadpilot_refresh', action.payload.refreshToken);
      if (action.payload.user) localStorage.setItem('leadpilot_user', JSON.stringify(action.payload.user));
      if (action.payload.organization) localStorage.setItem('leadpilot_org', JSON.stringify(action.payload.organization));
    },
    updateUserProfile: (state, action) => {
      state.user = { ...state.user, ...action.payload };
      localStorage.setItem('leadpilot_user', JSON.stringify(state.user));
    },
    updateOrgSettings: (state, action) => {
      state.organization = { ...state.organization, ...action.payload };
      localStorage.setItem('leadpilot_org', JSON.stringify(state.organization));
    },
    logout: (state) => {
      state.user = null;
      state.organization = null;
      state.token = null;
      state.refreshToken = null;
      state.isAuthenticated = false;
      state.error = null;
      localStorage.removeItem('leadpilot_token');
      localStorage.removeItem('leadpilot_refresh');
      localStorage.removeItem('leadpilot_user');
      localStorage.removeItem('leadpilot_org');
    },
    setLoading: (state, action) => {
      state.loading = action.payload;
    },
    setError: (state, action) => {
      state.error = action.payload;
      state.loading = false;
    },
    setResetTokenParam: (state, action) => {
      state.resetTokenParam = action.payload;
    }
  }
});

export const { 
  setCredentials, updateUserProfile, updateOrgSettings, logout, setLoading, setError, setResetTokenParam 
} = authSlice.actions;

export const store = configureStore({
  reducer: {
    auth: authSlice.reducer
  }
});

