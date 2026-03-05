/**
 * Redux store: single source of truth for client state.
 * Used by Provider in AppProviders.
 */
import { configureStore } from "@reduxjs/toolkit";
import { rootReducer } from "./rootReducer.js";

export const store = configureStore({
  reducer: rootReducer,
});
