import { createSlice, type PayloadAction } from "@reduxjs/toolkit";

export interface PhysicianState {
  token: string | null;
  loading: boolean;
  error: string | null;
}

const initialState: PhysicianState = { token: null, loading: false, error: null };

const physicianSlice = createSlice({
  name: "physician",
  initialState,
  reducers: {
    physicianRequestStarted(state) {
      state.loading = true;
      state.error = null;
    },
    physicianLoggedIn(state, { payload }: PayloadAction<string>) {
      state.token = payload;
      state.loading = false;
    },
    physicianLoggedOut() {
      return initialState;
    },
    physicianRequestFailed(state, { payload }: PayloadAction<string>) {
      state.loading = false;
      state.error = payload;
    },
  },
});

export const {
  physicianRequestStarted,
  physicianLoggedIn,
  physicianLoggedOut,
  physicianRequestFailed,
} = physicianSlice.actions;

export default physicianSlice.reducer;
