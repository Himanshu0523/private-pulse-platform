import { createContext, useContext, useCallback } from 'react'
import { Toaster, toast } from 'react-hot-toast'

const ToastContext = createContext()

export function ToastProvider({ children }) {
  const showToast = useCallback((message, type = 'success') => {
    toast[type](message)
  }, [])

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <Toaster position="top-right" />
    </ToastContext.Provider>
  )
}

// eslint-disable-next-line react-refresh/only-export-components
export const useToast = () => useContext(ToastContext)