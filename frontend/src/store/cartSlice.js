import { createAsyncThunk, createSlice } from "@reduxjs/toolkit";

import { api, extractError } from "../api/client";

export const fetchCart = createAsyncThunk(
  "cart/fetch",
  async (_, { rejectWithValue }) => {
    try {
      const { data } = await api.get("/cart/");
      return data;
    } catch (error) {
      return rejectWithValue(extractError(error));
    }
  },
);

export const addToCart = createAsyncThunk(
  "cart/add",
  async (payload, { rejectWithValue }) => {
    try {
      await api.post("/cart/items/", payload);
      const { data } = await api.get("/cart/");
      return data;
    } catch (error) {
      return rejectWithValue(extractError(error));
    }
  },
);

export const updateCartItem = createAsyncThunk(
  "cart/updateItem",
  async ({ id, quantity }, { rejectWithValue }) => {
    try {
      await api.put(`/cart/items/${id}/`, { quantity });
      const { data } = await api.get("/cart/");
      return data;
    } catch (error) {
      return rejectWithValue(extractError(error));
    }
  },
);

export const removeCartItem = createAsyncThunk(
  "cart/removeItem",
  async (id, { rejectWithValue }) => {
    try {
      await api.delete(`/cart/items/${id}/`);
      const { data } = await api.get("/cart/");
      return data;
    } catch (error) {
      return rejectWithValue(extractError(error));
    }
  },
);

const emptyCart = { id: null, items: [], item_count: 0, subtotal: "0.00" };

const cartSlice = createSlice({
  name: "cart",
  initialState: { data: emptyCart, loading: false, error: null },
  reducers: {
    resetCart(state) {
      state.data = emptyCart;
      state.error = null;
    },
    clearCartError(state) {
      state.error = null;
    },
  },
  extraReducers: (builder) => {
    const pending = (state) => {
      state.loading = true;
      state.error = null;
    };
    const fulfilled = (state, action) => {
      state.loading = false;
      state.data = action.payload;
    };
    const rejected = (state, action) => {
      state.loading = false;
      state.error = action.payload || action.error;
    };
    builder
      .addCase(fetchCart.pending, pending)
      .addCase(fetchCart.fulfilled, fulfilled)
      .addCase(fetchCart.rejected, rejected)
      .addCase(addToCart.pending, pending)
      .addCase(addToCart.fulfilled, fulfilled)
      .addCase(addToCart.rejected, rejected)
      .addCase(updateCartItem.pending, pending)
      .addCase(updateCartItem.fulfilled, fulfilled)
      .addCase(updateCartItem.rejected, rejected)
      .addCase(removeCartItem.pending, pending)
      .addCase(removeCartItem.fulfilled, fulfilled)
      .addCase(removeCartItem.rejected, rejected);
  },
});

export const { resetCart, clearCartError } = cartSlice.actions;
export default cartSlice.reducer;
