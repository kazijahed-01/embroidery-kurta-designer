
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState
} from 'react'
import { supabase } from '../lib/supabase'

const AuthContext = createContext(null)

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null)
  const [loading, setLoading] = useState(true)
  const [isAdmin, setIsAdmin] = useState(false)

  // Prevent an older profile request from overwriting newer auth state.
  const profileRequestId = useRef(0)

  const fetchUserProfile = useCallback(async (authUser) => {
    const userId =
      typeof authUser === 'string' ? authUser : authUser?.id

    if (!userId) return

    const requestId = ++profileRequestId.current

    try {
      const { data, error } = await supabase
        .from('profiles')
        .select('*')
        .eq('id', userId)
        .maybeSingle()

      // Ignore results from outdated requests.
      if (requestId !== profileRequestId.current) return

      if (error) {
        console.error('Could not load profile:', error)
      }

      if (data) {
        setUser(data)
        setIsAdmin(data.role === 'admin')
        return data
      }

      // A missing profile and a failed query are different situations.
      // Keep a safe temporary fallback for authenticated users.
      if (typeof authUser !== 'string') {
        const fallbackUser = {
          id: authUser.id,
          email: authUser.email,
          name:
            authUser.user_metadata?.name ||
            authUser.email?.split('@')[0] ||
            'User',
          phone: authUser.user_metadata?.phone || '',
          role: 'user'
        }

        setUser(fallbackUser)
        setIsAdmin(false)
        return fallbackUser
      }

      return null
    } catch (error) {
      if (requestId !== profileRequestId.current) return

      console.error('Unexpected profile loading error:', error)

      if (typeof authUser !== 'string') {
        const fallbackUser = {
          id: authUser.id,
          email: authUser.email,
          name:
            authUser.user_metadata?.name ||
            authUser.email?.split('@')[0] ||
            'User',
          phone: authUser.user_metadata?.phone || '',
          role: 'user'
        }

        setUser(fallbackUser)
        setIsAdmin(false)
        return fallbackUser
      }

      return null
    }
  }, [])

  useEffect(() => {
    let mounted = true

    const initializeAuth = async () => {
      setLoading(true)

      try {
        const {
          data: { session },
          error
        } = await supabase.auth.getSession()

        if (error) throw error
        if (!mounted) return

        if (session?.user) {
          await fetchUserProfile(session.user)
        } else {
          profileRequestId.current += 1
          setUser(null)
          setIsAdmin(false)
        }
      } catch (error) {
        console.error('Auth initialization failed:', error)

        if (mounted) {
          profileRequestId.current += 1
          setUser(null)
          setIsAdmin(false)
        }
      } finally {
        if (mounted) setLoading(false)
      }
    }

    void initializeAuth()

    const {
      data: { subscription }
    } = supabase.auth.onAuthStateChange((_event, session) => {
      // Defer Supabase queries until outside the auth callback.
      setTimeout(async () => {
        if (!mounted) return

        setLoading(true)

        try {
          if (session?.user) {
            await fetchUserProfile(session.user)
          } else {
            profileRequestId.current += 1
            setUser(null)
            setIsAdmin(false)
          }
        } catch (error) {
          console.error('Auth state update failed:', error)
        } finally {
          if (mounted) setLoading(false)
        }
      }, 0)
    })

    return () => {
      mounted = false
      profileRequestId.current += 1
      subscription.unsubscribe()
    }
  }, [fetchUserProfile])

  const signUp = async (email, password, name, phone) => {
    return supabase.auth.signUp({
      email: email.trim().toLowerCase(),
      password,
      options: {
        emailRedirectTo: `${window.location.origin}/login`,
        data: {
          name: name.trim(),
          phone: phone.trim()
        }
      }
    })
  }

  const signIn = async (email, password) => {
    return supabase.auth.signInWithPassword({
      email: email.trim().toLowerCase(),
      password
    })
  }

  const updatePassword = async (password) => {
    return supabase.auth.updateUser({ password })
  }

  const signOut = async () => {
    const { error } = await supabase.auth.signOut()

    if (!error) {
      profileRequestId.current += 1
      setUser(null)
      setIsAdmin(false)
    }

    return { error }
  }

  const updateProfile = async (updates) => {
    if (!user) {
      return {
        error: { message: 'You are not logged in.' }
      }
    }

    const allowedFields = [
      'name',
      'phone',
      'avatar_url',
      'bio'
    ]

    const safeUpdates = Object.fromEntries(
      Object.entries(updates).filter(([key]) =>
        allowedFields.includes(key)
      )
    )

    if (Object.keys(safeUpdates).length === 0) {
      return {
        error: {
          message: 'No permitted profile fields to update.'
        }
      }
    }

    const { data, error } = await supabase
      .from('profiles')
      .update(safeUpdates)
      .eq('id', user.id)
      .select()
      .single()

    if (data && !error) {
      setUser(data)
      setIsAdmin(data.role === 'admin')
    }

    return { data, error }
  }

  return (
    <AuthContext.Provider
      value={{
        user,
        loading,
        isAdmin,
        signUp,
        signIn,
        updatePassword,
        signOut,
        updateProfile,
        refreshProfile: fetchUserProfile
      }}
    >
      {children}
    </AuthContext.Provider>
  )
}

export function useAuth() {
  const context = useContext(AuthContext)

  if (!context) {
    throw new Error(
      'useAuth must be used within an AuthProvider'
    )
  }

  return context
}
