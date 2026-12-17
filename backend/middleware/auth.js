import { supabase } from '../lib/supabase.js'

export const authMiddleware = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return res.status(401).json({
        error: 'No token provided'
      })
    }

    const token = authHeader.substring(7)

    // Validate the Supabase access token
    const {
      data: { user: authUser },
      error: authError
    } = await supabase.auth.getUser(token)

    if (authError || !authUser) {
      return res.status(401).json({
        error: 'Invalid or expired token'
      })
    }

    // Load the user's profile from our database
    const {
      data: user,
      error: profileError
    } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .single()

    if (profileError || !user) {
      return res.status(401).json({
        error: 'User profile not found'
      })
    }

    req.user = user
    req.authUser = authUser

    next()
  } catch (error) {
    console.error('Auth middleware error:', error)

    return res.status(401).json({
      error: 'Authentication failed'
    })
  }
}

export const adminMiddleware = (req, res, next) => {
  if (req.user?.role !== 'admin') {
    return res.status(403).json({
      error: 'Admin access required'
    })
  }

  next()
}

export const optionalAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      return next()
    }

    const token = authHeader.substring(7)

    const {
      data: { user: authUser },
      error: authError
    } = await supabase.auth.getUser(token)

    if (authError || !authUser) {
      return next()
    }

    const { data: user } = await supabase
      .from('profiles')
      .select('*')
      .eq('id', authUser.id)
      .single()

    if (user) {
      req.user = user
      req.authUser = authUser
    }

    next()
  } catch (error) {
    next()
  }
}