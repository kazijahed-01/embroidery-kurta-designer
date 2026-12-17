import express from 'express'
import { body, param, query, validationResult } from 'express-validator'
import { supabase } from '../lib/supabase.js'
import { catchAsync, AppError } from '../middleware/errorHandler.js'

const router = express.Router()

// ============================================================
// ALLOWED DATABASE VALUES
// ============================================================

const categories = [
  'Nature',
  'Traditional',
  'Modern',
  'Heritage',
  'Contemporary',
  'Premium',
  'Spiritual'
]

const positions = [
  'neck',
  'chest',
  'sleeves',
  'front',
  'back',
  'bottom'
]

const statuses = [
  'active',
  'draft',
  'archived'
]

// Only these fields may be written to embroidery_designs.
const writableFields = [
  'name',
  'description',
  'category',
  'price',
  'positions',
  'tags',
  'image_url',
  'preview_url',
  'status'
]

// ============================================================
// VALIDATION HELPER
// ============================================================

const validate = (req, res, next) => {
  const errors = validationResult(req)

  if (!errors.isEmpty()) {
    return res.status(400).json({
      errors: errors.array()
    })
  }

  next()
}

// ============================================================
// SUPABASE AUTHENTICATION FOR EMBROIDERY ADMIN ROUTES
// ============================================================
// The frontend currently logs in directly with Supabase Auth.
// Therefore admin embroidery requests send the Supabase
// access token:
//
// Authorization: Bearer <supabase-access-token>
//
// We verify that token with Supabase, then load the user's
// profile and check role === 'admin'.
// ============================================================

const embroideryAdminAuth = async (req, res, next) => {
  try {
    const authHeader = req.headers.authorization

    if (
      !authHeader ||
      !authHeader.startsWith('Bearer ')
    ) {
      return res.status(401).json({
        error: 'Authentication required'
      })
    }

    const token = authHeader.slice(7).trim()

    if (!token) {
      return res.status(401).json({
        error: 'Authentication required'
      })
    }

    // Verify the Supabase access token.
    const {
      data: { user },
      error: userError
    } = await supabase.auth.getUser(token)

    if (userError || !user) {
      console.error(
        'Embroidery authentication failed:',
        userError
      )

      return res.status(401).json({
        error: 'Invalid or expired session'
      })
    }

    // Load the user's profile using the verified user ID.
    const {
      data: profile,
      error: profileError
    } = await supabase
      .from('profiles')
      .select('id, email, name, role, status')
      .eq('id', user.id)
      .single()

    if (profileError || !profile) {
      console.error(
        'Embroidery profile lookup failed:',
        profileError
      )

      return res.status(401).json({
        error: 'User profile not found'
      })
    }

    if (profile.status === 'banned') {
      return res.status(403).json({
        error: 'Account access denied'
      })
    }

    if (profile.role !== 'admin') {
      return res.status(403).json({
        error: 'Admin access required'
      })
    }

    req.user = profile

    next()
  } catch (error) {
    console.error(
      'Embroidery admin authentication error:',
      error
    )

    return res.status(401).json({
      error: 'Authentication failed'
    })
  }
}

// ============================================================
// SAFE WRITE DATA
// ============================================================

const getSafeDesignData = bodyData => {
  const safeData = {}

  for (const field of writableFields) {
    if (bodyData[field] !== undefined) {
      safeData[field] = bodyData[field]
    }
  }

  return safeData
}

// ============================================================
// GET EMBROIDERY DESIGNS
// ============================================================
// Public requests:
//   Only active designs.
//
// Authenticated admin requests:
//   May request all statuses.
//
// Examples:
//   GET /api/embroidery
//   GET /api/embroidery?status=active
//   GET /api/embroidery?status=draft
// ============================================================

router.get(
  '/',
  [
    query('page')
      .optional()
      .isInt({ min: 1 }),

    query('limit')
      .optional()
      .isInt({ min: 1, max: 100 }),

    query('search')
      .optional()
      .isString(),

    query('category')
      .optional()
      .isIn(categories),

    query('status')
      .optional()
      .isIn(statuses),

    validate
  ],
  catchAsync(async (req, res) => {
    const page =
      parseInt(req.query.page, 10) || 1

    const limit =
      parseInt(req.query.limit, 10) || 20

    const offset =
      (page - 1) * limit

    // --------------------------------------------------------
    // Check whether this is a verified admin request.
    // Public requests remain allowed.
    // --------------------------------------------------------

    let isAdmin = false

    const authHeader =
      req.headers.authorization

    if (
      authHeader &&
      authHeader.startsWith('Bearer ')
    ) {
      const token =
        authHeader.slice(7).trim()

      if (token) {
        const {
          data: { user }
        } = await supabase.auth.getUser(token)

        if (user?.id) {
          const {
            data: profile
          } = await supabase
            .from('profiles')
            .select('role, status')
            .eq('id', user.id)
            .maybeSingle()

          isAdmin =
            profile?.role === 'admin' &&
            profile?.status !== 'banned'
        }
      }
    }

    let dbQuery = supabase
      .from('embroidery_designs')
      .select('*', {
        count: 'exact'
      })
      .order('created_at', {
        ascending: false
      })

    // --------------------------------------------------------
    // Non-admin users must only receive active designs.
    // --------------------------------------------------------

    if (!isAdmin) {
      dbQuery =
        dbQuery.eq(
          'status',
          'active'
        )
    } else if (req.query.status) {
      dbQuery =
        dbQuery.eq(
          'status',
          req.query.status
        )
    }

    // --------------------------------------------------------
    // Search
    // --------------------------------------------------------

    if (req.query.search) {
      const search =
        req.query.search.trim()

      if (search) {
        dbQuery =
          dbQuery.ilike(
            'name',
            `%${search}%`
          )
      }
    }

    // --------------------------------------------------------
    // Category
    // --------------------------------------------------------

    if (req.query.category) {
      dbQuery =
        dbQuery.eq(
          'category',
          req.query.category
        )
    }

    // --------------------------------------------------------
    // Pagination
    // --------------------------------------------------------

    dbQuery =
      dbQuery.range(
        offset,
        offset + limit - 1
      )

    const {
      data,
      error,
      count
    } = await dbQuery

    if (error) {
      throw new AppError(
        error.message,
        400
      )
    }

    const total =
      count || 0

    res.json({
      designs: data || [],

      pagination: {
        page,
        limit,
        total,

        totalPages:
          Math.ceil(
            total / limit
          )
      }
    })
  })
)

// ============================================================
// GET CATEGORIES
// ============================================================

router.get(
  '/categories',
  catchAsync(async (req, res) => {
    const {
      data,
      error
    } = await supabase
      .from('embroidery_designs')
      .select('category')
      .eq('status', 'active')
      .neq('category', null)

    if (error) {
      throw new AppError(
        error.message,
        400
      )
    }

    const uniqueCategories = [
      ...new Set(
        (data || [])
          .map(item => item.category)
          .filter(Boolean)
      )
    ]

    res.json({
      categories: uniqueCategories
    })
  })
)

// ============================================================
// GET POSITIONS
// ============================================================

router.get('/positions', (req, res) => {
  res.json({
    positions: [
      {
        id: 'neck',
        name: 'Neck',
        x: 50,
        y: 15
      },
      {
        id: 'chest',
        name: 'Chest',
        x: 50,
        y: 35
      },
      {
        id: 'sleeves',
        name: 'Sleeves',
        x: 15,
        y: 40
      },
      {
        id: 'front',
        name: 'Front Center',
        x: 50,
        y: 55
      },
      {
        id: 'back',
        name: 'Back Center',
        x: 50,
        y: 55
      },
      {
        id: 'bottom',
        name: 'Bottom Hem',
        x: 50,
        y: 85
      }
    ]
  })
})

// ============================================================
// CREATE EMBROIDERY DESIGN - ADMIN ONLY
// ============================================================

router.post(
  '/',
  embroideryAdminAuth,
  [
    body('name')
      .trim()
      .notEmpty()
      .withMessage(
        'Design name is required'
      ),

    body('description')
      .optional({
        nullable: true
      })
      .isString(),

    body('category')
      .isIn(categories)
      .withMessage(
        'Invalid embroidery category'
      ),

    body('price')
      .isFloat({ min: 0 })
      .withMessage(
        'Price must be 0 or greater'
      ),

    body('positions')
      .isArray({ min: 1 })
      .withMessage(
        'Select at least one position'
      ),

    body('positions.*')
      .isIn(positions)
      .withMessage(
        'Invalid embroidery position'
      ),

    body('tags')
      .optional()
      .isArray()
      .withMessage(
        'Tags must be an array'
      ),

    body('tags.*')
      .optional()
      .isString(),

    body('image_url')
      .optional({
        nullable: true,
        checkFalsy: true
      })
      .isURL()
      .withMessage(
        'Image URL must be a valid URL'
      ),

    body('preview_url')
      .optional({
        nullable: true,
        checkFalsy: true
      })
      .isURL()
      .withMessage(
        'Preview URL must be a valid URL'
      ),

    body('status')
      .optional()
      .isIn(statuses)
      .withMessage(
        'Invalid design status'
      ),

    validate
  ],
  catchAsync(async (req, res) => {
    const designData =
      getSafeDesignData(
        req.body
      )

    designData.name =
      designData.name.trim()

    designData.price =
      Number(designData.price)

    designData.description =
      designData.description?.trim() ||
      null

    designData.image_url =
      designData.image_url?.trim() ||
      null

    designData.preview_url =
      designData.preview_url?.trim() ||
      null

    designData.status =
      designData.status ||
      'active'

    designData.tags =
      Array.isArray(
        designData.tags
      )
        ? designData.tags
            .map(tag =>
              String(tag).trim()
            )
            .filter(Boolean)
        : []

    // Never trust created_by from the browser.
    designData.created_by =
      req.user.id

    const {
      data,
      error
    } = await supabase
      .from(
        'embroidery_designs'
      )
      .insert(designData)
      .select('*')
      .single()

    if (error) {
      throw new AppError(
        error.message,
        400
      )
    }

    res.status(201).json({
      design: data
    })
  })
)

// ============================================================
// UPDATE EMBROIDERY DESIGN - ADMIN ONLY
// ============================================================

router.put(
  '/:id',
  embroideryAdminAuth,
  [
    param('id')
      .isUUID()
      .withMessage(
        'Invalid design ID'
      ),

    body('name')
      .optional()
      .trim()
      .notEmpty()
      .withMessage(
        'Design name cannot be empty'
      ),

    body('description')
      .optional({
        nullable: true
      })
      .isString(),

    body('category')
      .optional()
      .isIn(categories)
      .withMessage(
        'Invalid embroidery category'
      ),

    body('price')
      .optional()
      .isFloat({ min: 0 })
      .withMessage(
        'Price must be 0 or greater'
      ),

    body('positions')
      .optional()
      .isArray({ min: 1 })
      .withMessage(
        'Select at least one position'
      ),

    body('positions.*')
      .optional()
      .isIn(positions)
      .withMessage(
        'Invalid embroidery position'
      ),

    body('tags')
      .optional()
      .isArray()
      .withMessage(
        'Tags must be an array'
      ),

    body('tags.*')
      .optional()
      .isString(),

    body('image_url')
      .optional({
        nullable: true,
        checkFalsy: true
      })
      .isURL()
      .withMessage(
        'Image URL must be a valid URL'
      ),

    body('preview_url')
      .optional({
        nullable: true,
        checkFalsy: true
      })
      .isURL()
      .withMessage(
        'Preview URL must be a valid URL'
      ),

    body('status')
      .optional()
      .isIn(statuses)
      .withMessage(
        'Invalid design status'
      ),

    validate
  ],
  catchAsync(async (req, res) => {
    const updates =
      getSafeDesignData(
        req.body
      )

    if (
      Object.keys(updates).length === 0
    ) {
      throw new AppError(
        'No valid fields to update',
        400
      )
    }

    if (
      updates.name !== undefined
    ) {
      updates.name =
        updates.name.trim()
    }

    if (
      updates.price !== undefined
    ) {
      updates.price =
        Number(updates.price)
    }

    if (
      updates.description !==
      undefined
    ) {
      updates.description =
        updates.description?.trim() ||
        null
    }

    if (
      updates.image_url !==
      undefined
    ) {
      updates.image_url =
        updates.image_url?.trim() ||
        null
    }

    if (
      updates.preview_url !==
      undefined
    ) {
      updates.preview_url =
        updates.preview_url?.trim() ||
        null
    }

    if (
      updates.tags !== undefined
    ) {
      updates.tags =
        updates.tags
          .map(tag =>
            String(tag).trim()
          )
          .filter(Boolean)
    }

    const {
      data,
      error
    } = await supabase
      .from(
        'embroidery_designs'
      )
      .update(updates)
      .eq(
        'id',
        req.params.id
      )
      .select('*')
      .maybeSingle()

    if (error) {
      throw new AppError(
        error.message,
        400
      )
    }

    if (!data) {
      throw new AppError(
        'Embroidery design not found',
        404
      )
    }

    res.json({
      design: data
    })
  })
)

// ============================================================
// DELETE EMBROIDERY DESIGN - ADMIN ONLY
// ============================================================

router.delete(
  '/:id',
  embroideryAdminAuth,
  [
    param('id')
      .isUUID()
      .withMessage(
        'Invalid design ID'
      ),

    validate
  ],
  catchAsync(async (req, res) => {
    const {
      data,
      error
    } = await supabase
      .from(
        'embroidery_designs'
      )
      .delete()
      .eq(
        'id',
        req.params.id
      )
      .select('id')
      .maybeSingle()

    if (error) {
      throw new AppError(
        error.message,
        400
      )
    }

    if (!data) {
      throw new AppError(
        'Embroidery design not found',
        404
      )
    }

    res.json({
      message:
        'Design deleted successfully'
    })
  })
)

export default router