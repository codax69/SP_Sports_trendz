import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { api, extractError, setAccessToken } from "../api/client";

export const login = createAsyncThunk(
  "auth/login",
  async (credentials, { rejectWithValue }) => {
    try {
      const { data } = await api.post("/auth/login/", credentials);
      setAccessToken(data.access);
      return data.user;
    } catch (error) {
      return rejectWithValue(extractError(error));
    }
  },
);

export const adminLogin = createAsyncThunk('auth/adminLogin', async (credentials, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/admin/login/', credentials)
    setAccessToken(data.access)
    return data.user
  } catch (error) {
    return rejectWithValue(extractError(error))
  }
})

export const register = createAsyncThunk('auth/register', async (payload, { rejectWithValue }) => {
  try {
    await api.post('/auth/register/', payload)
    const { data } = await api.post('/auth/login/', {
      email: payload.email,
      password: payload.password,
    })
    setAccessToken(data.access)
    return data.user
  } catch (error) {
    return rejectWithValue(extractError(error))
  }
})

export const restoreSession = createAsyncThunk(
  "auth/restoreSession",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.post("/auth/token/refresh/", {});
      setAccessToken(data.access);
      const profile = await api.get("/auth/profile/");
      return profile.data;
    } catch (error) {
      setAccessToken(null);
      return rejectWithValue(extractError(error));
    }
  },
  {
    condition: (_, { getState }) => {
      const auth = getState().auth;
      return !auth.initialized && !auth.restorePending;
    },
  },
);

export const fetchProfile = createAsyncThunk(
  "auth/fetchProfile",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/auth/profile/");
      return data;
    } catch (error) {
      return rejectWithValue(extractError(error));
    }
  },
);

export const updateProfile = createAsyncThunk(
  "auth/updateProfile",
  async (payload, { rejectWithValue }) => {
    try {
      const { data } = await api.put("/auth/profile/", payload);
      return data;
    } catch (error) {
      return rejectWithValue(extractError(error));
    }
  },
);

export const logout = createAsyncThunk("auth/logout", async () => {
  try {
    await api.post("/auth/logout/", {});
  } finally {
    setAccessToken(null);
  }
});

const initialState = {
  user: null,
  initialized: false,
  restorePending: false,
  loading: false,
  error: null,
};

const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearAuth(state) {
      state.user = null;
      setAccessToken(null);
    },
    clearAuthError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.initialized = true;
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error;
      })
      .addCase(register.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(adminLogin.pending, (state) => { state.loading = true; state.error = null })
      .addCase(adminLogin.fulfilled, (state, action) => {
        state.loading = false
        state.user = action.payload
        state.initialized = true
      })
      .addCase(adminLogin.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload || action.error
      })
      .addCase(register.pending, (state) => { state.loading = true; state.error = null })
      .addCase(register.fulfilled, (state, action) => {
        state.loading = false;
        state.user = action.payload;
        state.initialized = true;
      })
      .addCase(register.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload || action.error;
      })
      .addCase(restoreSession.pending, (state) => {
        state.initialized = false;
        state.restorePending = true;
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.user = action.payload;
        state.initialized = true;
        state.restorePending = false;
      })
      .addCase(restoreSession.rejected, (state) => {
        state.initialized = true;
        state.restorePending = false;
      })
      .addCase(fetchProfile.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.user = action.payload;
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
      });
  },
});

export const { clearAuth, clearAuthError } = authSlice.actions;
export default authSlice.reducer;
