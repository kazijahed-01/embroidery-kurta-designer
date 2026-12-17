import express from 'express'
import { body, query, validationResult } from 'express-validator'
import { supabase } from '../lib/supabase.js'
import { authMiddleware, adminMiddleware } from '../middleware/auth.js'
import { catchAsync, AppError } from '../middleware/errorHandler.js'

const router = express.Router()

// Validation middleware
const validate = (req, res, next) => {
  const errors = validationResult(req)

  if (!errors.isEmpty()) {
    return res.status(400).json({
      errors: errors.array()
    })
  }

  next()
}

// =====================================================
// GET ALL PRODUCTS
// =====================================================
router.get('/', [
  query('page').optional().isInt({ min: 1 }),
  query('limit').optional().isInt({ min: 1, max: 100 }),
  query('search').optional().isString(),
  query('style').optional().isString(),
  query('fabric').optional().isString(),
  query('status').optional().isIn(['active', 'draft', 'archived'])
], catchAsync(async (req, res) => {
  const page = parseInt(req.query.page) || 1
  const limit = parseInt(req.query.limit) || 20
  const offset = (page - 1) * limit

  let productQuery = supabase
    .from('products')
    .select('*', { count: 'exact' })
    .order('created_at', { ascending: false })
    .range(offset, offset + limit - 1)

  // Search by product name
  if (req.query.search) {
    productQuery = productQuery.ilike(
      'name',
      `%${req.query.search}%`
    )
  }

  // Filter by style
  if (req.query.style) {
    productQuery = productQuery.eq(
      'style',
      req.query.style
    )
  }

  // Filter by fabric
  if (req.query.fabric) {
    productQuery = productQuery.eq(
      'fabric',
      req.query.fabric
    )
  }

  // Filter by status
  if (req.query.status) {
    productQuery = productQuery.eq(
      'status',
      req.query.status
    )
  }

  const { data, error, count } = await productQuery

  if (error) {
    throw new AppError(error.message, 400)
  }

  res.json({
    products: data,
    pagination: {
      page,
      limit,
      total: count,
      totalPages: Math.ceil(count / limit)
    }
  })
}))

// =====================================================
// GET SINGLE PRODUCT
// =====================================================
router.get('/:id', catchAsync(async (req, res) => {
  const { data, error } = await supabase
    .from('products')
    .select('*')
    .eq('id', req.params.id)
    .single()

  if (error) {
    throw new AppError('Product not found', 404)
  }

  res.json({
    product: data
  })
}))

// =====================================================
// CREATE PRODUCT - ADMIN ONLY
// =====================================================
router.post('/', [
  authMiddleware,
  adminMiddleware,

  body('name')
    .trim()
    .notEmpty(),

  body('style')
    .isIn([
      'Straight Kurta',
      'Anarkali',
      'A-Line',
      'Short Kurti',
      'Long Kurta',
      'Western Kurti'
    ]),

  body('fabric')
    .isIn([
      'Cotton',
      'Silk',
      'Linen',
      'Chanderi',
      'Rayon'
    ]),

  body('base_price')
    .isFloat({ min: 0 }),

  body('embroidery_price')
    .isFloat({ min: 0 }),

  body('status')
    .optional()
    .isIn(['active', 'draft', 'archived']),

  validate

], catchAsync(async (req, res) => {
  const productData = {
    ...req.body,
    created_by: req.user.id
  }

  const { data, error } = await supabase
    .from('products')
    .insert(productData)
    .select()
    .single()

  if (error) {
    throw new AppError(error.message, 400)
  }

  res.status(201).json({
    product: data
  })
}))

// =====================================================
// UPDATE PRODUCT - ADMIN ONLY
// =====================================================
router.put('/:id', [
  authMiddleware,
  adminMiddleware
], catchAsync(async (req, res) => {
  const { data, error } = await supabase
    .from('products')
    .update(req.body)
    .eq('id', req.params.id)
    .select()
    .single()

  if (error) {
    throw new AppError(error.message, 400)
  }

  res.json({
    product: data
  })
}))

// =====================================================
// DELETE PRODUCT - ADMIN ONLY
// =====================================================
router.delete('/:id', [
  authMiddleware,
  adminMiddleware
], catchAsync(async (req, res) => {
  const { error } = await supabase
    .from('products')
    .delete()
    .eq('id', req.params.id)

  if (error) {
    throw new AppError(error.message, 400)
  }

  res.json({
    message: 'Product deleted successfully'
  })
}))

export default router