/**
 * =====================================================
 * 📡 TanStack Query client: defaults, cache, global onError
 * =====================================================
 *
 * WHY: One QueryClient so all useQuery/useMutation share cache and default behavior.
 *      handleGlobalError here so every failed query/mutation can show a toast (unless 401/field errors).
 *
 * WHEN: Created once, provided via QueryClientProvider in AppProviders.
 *
 * FLOW: Query/mutation fails → error is already NormalizedError (from axios) → onError runs
 *       → handleGlobalError(error) → toast or skip (401 / field errors).
 */

import { QueryClient } from "@tanstack/react-query";
import { handleGlobalError } from "../utils/errorUtils.js";

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60 * 1000, // 1 min
      retry: 1,
      refetchOnWindowFocus: false,
      onError: handleGlobalError,
    },
    mutations: {
      onError: handleGlobalError,
    },
  },
});
