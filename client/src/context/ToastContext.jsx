import { createContext, useContext, useCallback } from 'react'
import { Toaster, toast } from 'react-hot-toast'

const ToastContext = createContext()

export function ToastProvider({ children }) {
  const showToast = useCallback((message, type = 'success') => {
    if (type === 'error') {
      toast.error(message)
    } else if (type === 'success') {
      toast.success(message)
    } else if (type === 'loading') {
      toast.loading(message)
    } else if (type === 'info') {
      toast(message, { icon: 'ℹ️' })
    } else if (typeof toast[type] === 'function') {
      toast[type](message)
    } else {
      toast(message)
    }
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