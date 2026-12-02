import { QueryClientProvider } from '@tanstack/react-query'
import { RouterProvider } from 'react-router'
import { Toaster } from 'sonner'
import { useTheme } from '@/shared/lib'
import { queryClient } from './providers/queryClient'
import { router } from './routing/router'
import './styles/index.css'

export function App() {
  const [theme] = useTheme()
  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster
        theme={theme}
        position="bottom-right"
        richColors
        closeButton
        // Above the bottom tab bar on phones.
        mobileOffset={{ bottom: 72 }}
      />
    </QueryClientProvider>
  )
}
