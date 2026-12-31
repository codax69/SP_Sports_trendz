import { createAsyncThunk, createSlice } from '@reduxjs/toolkit'

import { api, extractError, setAccessToken } from '../api/client'

export const login = createAsyncThunk('auth/login', async (credentials, { rejectWithValue }) => {
  try {
    const { data } = await api.post('/admin/login/', credentials)
    if (!(data.user?.is_staff && data.user?.is_superuser)) {
      setAccessToken(null)
      return rejectWithValue('This account does not have superuser admin access.')
    }
    setAccessToken(data.access)
    return data.user
  } catch (error) {
    return rejectWithValue(extractError(error, 'Unable to sign in.'))
  }
})

export const restoreSession = createAsyncThunk(
  'auth/restoreSession',
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.post('/auth/token/refresh/', {})
      setAccessToken(data.access)
      const profile = await api.get('/auth/profile/')
      if (!(profile.data.is_staff && profile.data.is_superuser)) {
        setAccessToken(null)
        return rejectWithValue('This account does not have superuser admin access.')
      }
      return profile.data
    } catch (error) {
      setAccessToken(null)
      return rejectWithValue(extractError(error))
    }
  },
  {
    condition: (_, { getState }) => {
      const auth = getState().auth
      return !auth.initialized && !auth.restorePending
    },
  },
)

export const logout = createAsyncThunk('auth/logout', async () => {
  try {
    await api.post('/auth/logout/', {})
  } finally {
    setAccessToken(null)
  }
})

const initialState = {
  user: null,
  initialized: false,
  restorePending: false,
  loading: false,
  error: null,
}

const authSlice = createSlice({
  name: 'auth',
  initialState,
  reducers: {
    clearAuth(state) {
      state.user = null
      setAccessToken(null)
    },
    clearAuthError(state) {
      state.error = null
    },
  },
  extraReducers: (builder) => {
    builder
      .addCase(login.pending, (state) => {
        state.loading = true
        state.error = null
      })
      .addCase(login.fulfilled, (state, action) => {
        state.loading = false
        state.user = action.payload
        state.initialized = true
      })
      .addCase(login.rejected, (state, action) => {
        state.loading = false
        state.error = action.payload || action.error.message
      })
      .addCase(restoreSession.pending, (state) => {
        state.initialized = false
        state.restorePending = true
      })
      .addCase(restoreSession.fulfilled, (state, action) => {
        state.user = action.payload
        state.initialized = true
        state.restorePending = false
      })
      .addCase(restoreSession.rejected, (state) => {
        state.initialized = true
        state.restorePending = false
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null
      })
  },
})

export const { clearAuth, clearAuthError } = authSlice.actions
export default authSlice.reducer
