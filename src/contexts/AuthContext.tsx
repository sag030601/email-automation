import { createContext, useContext, useState, useEffect, useCallback, type ReactNode } from 'react'
import api from '@/lib/api'

interface User {
  id: string
  name: string
  email: string
  role: string
  tenantId: string
  emailVerified: boolean
  createdAt: string
}

interface Tenant {
  id: string
  name: string
  slug: string
  plan: string
  emailsUsed: number
  emailsLimit: number
  campaignsUsed: number
  campaignsLimit: number
  currentPeriodEnd: string
  settings: {
    timezone: string
    defaultFromName: string
    defaultFromEmail?: string
  }
}

interface AuthState {
  user: User | null
  tenant: Tenant | null
  isLoading: boolean
  isAuthenticated: boolean
  error: string | null
}

interface AuthContextType extends AuthState {
  login: (email: string, password: string) => Promise<void>
  register: (name: string, email: string, password: string, companyName?: string) => Promise<void>
  logout: () => void
  refreshUser: () => Promise<void>
  updateProfile: (data: { name: string }) => Promise<void>
  changePassword: (currentPassword: string, newPassword: string) => Promise<void>
  clearError: () => void
}

const AuthContext = createContext<AuthContextType | undefined>(undefined)

export function AuthProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<AuthState>({
    user: null,
    tenant: null,
    isLoading: true,
    isAuthenticated: false,
    error: null,
  })

  const setError = (error: string | null) => {
    setState((prev) => ({ ...prev, error }))
  }

  const clearError = () => setError(null)

  const checkAuth = useCallback(async () => {
    const token = localStorage.getItem('token')
    if (!token) {
      setState({
        user: null,
        tenant: null,
        isLoading: false,
        isAuthenticated: false,
        error: null,
      })
      return
    }

    try {
      const response = await api.get('/auth/me')
      const { user, tenant } = response.data
      
      setState({
        user,
        tenant,
        isLoading: false,
        isAuthenticated: true,
        error: null,
      })
    } catch {
      localStorage.removeItem('token')
      localStorage.removeItem('tenantId')
      setState({
        user: null,
        tenant: null,
        isLoading: false,
        isAuthenticated: false,
        error: null,
      })
    }
  }, [])

  useEffect(() => {
    checkAuth()
  }, [checkAuth])

  const login = async (email: string, password: string) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }))
    
    try {
      const response = await api.post('/auth/login', { email, password })
      const { token, user, tenant, tenantId } = response.data
      
      localStorage.setItem('token', token)
      localStorage.setItem('tenantId', tenantId)
      
      setState({
        user,
        tenant,
        isLoading: false,
        isAuthenticated: true,
        error: null,
      })
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } }
      const message = error.response?.data?.error || 'Login failed'
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: message,
      }))
      throw new Error(message)
    }
  }

  const register = async (name: string, email: string, password: string, companyName?: string) => {
    setState((prev) => ({ ...prev, isLoading: true, error: null }))
    
    try {
      const response = await api.post('/auth/register', {
        name,
        email,
        password,
        companyName,
      })
      const { token, user, tenant, tenantId } = response.data
      
      localStorage.setItem('token', token)
      localStorage.setItem('tenantId', tenantId)
      
      setState({
        user,
        tenant,
        isLoading: false,
        isAuthenticated: true,
        error: null,
      })
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } }
      const message = error.response?.data?.error || 'Registration failed'
      setState((prev) => ({
        ...prev,
        isLoading: false,
        error: message,
      }))
      throw new Error(message)
    }
  }

  const logout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('tenantId')
    setState({
      user: null,
      tenant: null,
      isLoading: false,
      isAuthenticated: false,
      error: null,
    })
  }

  const refreshUser = async () => {
    await checkAuth()
  }

  const updateProfile = async (data: { name: string }) => {
    try {
      const response = await api.put('/auth/profile', data)
      setState((prev) => ({
        ...prev,
        user: prev.user ? { ...prev.user, ...response.data.user } : null,
      }))
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } }
      throw new Error(error.response?.data?.error || 'Failed to update profile')
    }
  }

  const changePassword = async (currentPassword: string, newPassword: string) => {
    try {
      await api.put('/auth/password', { currentPassword, newPassword })
    } catch (err: unknown) {
      const error = err as { response?: { data?: { error?: string } } }
      throw new Error(error.response?.data?.error || 'Failed to change password')
    }
  }

  return (
    <AuthContext.Provider
      value={{
        ...state,
        login,
        register,
        logout,
        refreshUser,
        updateProfile,
        changePassword,
        clearError,
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)
  if (context === undefined) {
    throw new Error('useAuth must be used within an AuthProvider')
  }
  return context
}
