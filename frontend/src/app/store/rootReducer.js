/**
 * Root Redux reducer: combines all feature slices.
 * Add new slices here as we add features (e.g. uiSlice later).
 */
import { combineReducers } from "@reduxjs/toolkit";
import authReducer from "../../features/auth/store/authSlice.js";

export const rootReducer = combineReducers({
  auth: authReducer,
});
