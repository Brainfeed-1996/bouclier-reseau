import React from 'react'
import ReactDOM from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { Toaster } from 'react-hot-toast'
import { ThemeProvider } from '@/context/ThemeContext'
import { AppProvider } from '@/context/AppContext'
import { HelpProvider } from '@/context/HelpContext'
import { WebSocketProvider } from '@/context/WebSocketContext'
import { I18nextProvider } from 'react-i18next'
import i18n from '@/i18n'
import App from '@/App'
import '@/styles/globals.css'

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 1000 * 30,
      gcTime: 1000 * 60 * 5,
      retry: 1,
      refetchOnWindowFocus: false,
    },
  },
})

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <AppProvider>
          <WebSocketProvider>
            <I18nextProvider i18n={i18n}>
              <HelpProvider>
                <App />
              </HelpProvider>
            </I18nextProvider>
            <Toaster
              position="top-right"
              toastOptions={{
                duration: 4000,
                style: {
                  background: 'rgba(17, 24, 39, 0.95)',
                  border: '1px solid rgba(51, 65, 85, 0.5)',
                  color: '#fff',
                  backdropFilter: 'blur(20px)',
                  borderRadius: '1rem',
                  padding: '1rem',
                  boxShadow: '0 25px 50px -12px rgba(0, 0, 0, 0.5)',
                },
                success: {
                  iconTheme: {
                    primary: '#22c55e',
                    secondary: '#fff',
                  },
                },
                error: {
                  iconTheme: {
                    primary: '#ef4444',
                    secondary: '#fff',
                  },
                },
              }}
            />
          </WebSocketProvider>
        </AppProvider>
      </ThemeProvider>
    </QueryClientProvider>
  </React.StrictMode>
)