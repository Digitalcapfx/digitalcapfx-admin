import { QueryClient } from '@tanstack/react-query';

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: true, // Auto-update admin audit feeds when focusing tab
      retry: 1,
      staleTime: 1000 * 10, // Admin ledger views need to stay relatively fresh (10s stale time)
    },
  },
});
