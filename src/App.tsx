/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';
import { BrowserRouter } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { PlatformProvider } from './store';
import AppRoutes from './routes';

// Build the global single-instance Query cache client
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
      staleTime: 60000, // 1 minute stale time boundary
    },
  },
});

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <PlatformProvider>
        <BrowserRouter>
          <AppRoutes />
        </BrowserRouter>
      </PlatformProvider>
    </QueryClientProvider>
  );
}
