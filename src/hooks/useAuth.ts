import { useCallback, useEffect, useState } from 'react'

import {
  getCurrentUser,
  login as loginRequest,
  signup as signupRequest,
  logout as logoutRequest,
  type User,
} from '../lib/auth'

export function useAuth() {
  const [user, setUser] = useState<User | null>(null)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')

  /* =========================
     CHECK EXISTING SESSION
  ========================= */

  const checkSession = useCallback(async () => {
    setLoading(true)
    setError('')

    try {
      const currentUser = await getCurrentUser()

      setUser(currentUser)
    } catch (err) {
      setUser(null)

      setError(
        err instanceof Error
          ? err.message
          : 'Unable to verify your session.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    let active = true
    void getCurrentUser().then(
      (currentUser) => {
        if (!active) return
        setUser(currentUser)
        setLoading(false)
      },
      (err: unknown) => {
        if (!active) return
        setUser(null)
        setError(err instanceof Error ? err.message : 'Unable to verify your session.')
        setLoading(false)
      }
    )
    return () => { active = false }
  }, [])

  /* =========================
     LOGIN
  ========================= */

  async function login(
    email: string,
    password: string
  ): Promise<boolean> {
    setLoading(true)
    setError('')

    try {
      const currentUser = await loginRequest(
        email.trim(),
        password
      )

      setUser(currentUser)

      return true
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Login failed. Please try again.'
      )

      return false
    } finally {
      setLoading(false)
    }
  }

  /* =========================
     SIGNUP
  ========================= */

  async function signup(
    email: string,
    password: string
  ): Promise<boolean> {
    setLoading(true)
    setError('')

    try {
      const currentUser = await signupRequest(
        email.trim(),
        password
      )

      setUser(currentUser)

      return true
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Signup failed. Please try again.'
      )

      return false
    } finally {
      setLoading(false)
    }
  }

  /* =========================
     LOGOUT
  ========================= */

  async function logout(): Promise<boolean> {
    setLoading(true)
    setError('')

    try {
      await logoutRequest()

      setUser(null)

      return true
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Logout failed. Please try again.'
      )

      return false
    } finally {
      setLoading(false)
    }
  }

  /* =========================
     CLEAR ERROR
  ========================= */

  function clearError() {
    setError('')
  }

  /* =========================
     RETURN AUTHENTICATION DATA
  ========================= */

  return {
    user,
    loading,
    error,
    isAuthenticated: user !== null,
    login,
    signup,
    logout,
    clearError,
    checkSession,
  }
}
