import { QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router-dom'
import { ThemeProvider } from '@/context/ThemeContext'
import { AuthProvider } from '@/context/AuthContext'
import { ToastProvider } from '@/context/ToastContext'
import { SocketProvider } from '@/context/SocketProvider'
import { EncryptionProvider } from '@/context/EncryptionContext'
import { WorkspaceProvider } from '@/context/WorkspaceContext'
import { queryClient } from './queryClient'

export function AppProviders({ children }) {
  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider>
        <BrowserRouter>
          <ToastProvider>
            <AuthProvider>
              <WorkspaceProvider>
                <SocketProvider>
                  <EncryptionProvider>
                    {children}
                  </EncryptionProvider>
                </SocketProvider>
              </WorkspaceProvider>
            </AuthProvider>
          </ToastProvider>
        </BrowserRouter>
      </ThemeProvider>
    </QueryClientProvider>
  )
}