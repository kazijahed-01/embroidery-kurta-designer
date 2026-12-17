import express from 'express'
import { body, validationResult } from 'express-validator'

import { supabase } from '../lib/supabase.js'
import {
  authMiddleware,
  adminMiddleware
} from '../middleware/auth.js'

import {
  catchAsync,
  AppError
} from '../middleware/errorHandler.js'

const router = express.Router()

const validate = (req, res, next) => {
  const errors = validationResult(req)

  if (!errors.isEmpty()) {
    return res.status(400).json({
      errors: errors.array()
    })
  }

  next()
}

/*
|--------------------------------------------------------------------------
| GET /api/pricing
|--------------------------------------------------------------------------
| Public endpoint.
| Used by Design Studio to get current prices.
|--------------------------------------------------------------------------
*/

router.get(
  '/',
  catchAsync(async (req, res) => {
    const [
      { data: styles, error: stylesError },
      { data: fabrics, error: fabricsError }
    ] = await Promise.all([
      supabase
        .from('kurta_style_prices')
        .select('id, name, price')
        .order('id'),

      supabase
        .from('fabric_prices')
        .select('id, name, price, image_url')
        .order('id')
    ])

    if (stylesError) {
      throw new AppError(stylesError.message, 400)
    }

    if (fabricsError) {
      throw new AppError(fabricsError.message, 400)
    }

    res.json({
      styles: styles || [],
      fabrics: fabrics || []
    })
  })
)


/*
|--------------------------------------------------------------------------
| PATCH /api/pricing/kurta-style/:id
|--------------------------------------------------------------------------
| Admin only.
| Updates the price of one kurta style.
|--------------------------------------------------------------------------
*/

router.patch(
  '/kurta-style/:id',
  authMiddleware,
  adminMiddleware,
  [
    body('price')
      .isFloat({ min: 0 })
      .withMessage('Price must be a number greater than or equal to 0'),

    validate
  ],
  catchAsync(async (req, res) => {
    const price = Number(req.body.price)

    const { data, error } = await supabase
      .from('kurta_style_prices')
      .update({
        price
      })
      .eq('id', req.params.id)
      .select('id, name, price')
      .single()

    if (error) {
      throw new AppError(error.message, 400)
    }

    res.json({
      message: 'Kurta style price updated successfully',
      style: data
    })
  })
)


/*
|--------------------------------------------------------------------------
| PATCH /api/pricing/fabric/:id
|--------------------------------------------------------------------------
| Admin only.
| Updates the price of one fabric.
|--------------------------------------------------------------------------
*/


router.patch(
  '/fabric/:id',
  authMiddleware,
  adminMiddleware,
  [
    body('price')
      .optional()
      .isFloat({ min: 0 })
      .withMessage('Price must be a number greater than or equal to 0'),

    body('image_url')
      .optional({ nullable: true })
      .isURL({
        protocols: ['http', 'https'],
        require_protocol: true
      })
      .withMessage('Image URL must be a valid HTTP or HTTPS URL'),

    validate
  ],
  catchAsync(async (req, res) => {
    const updates = {}

    // Update the price only when a price was provided.
    if (req.body.price !== undefined) {
      updates.price = Number(req.body.price)
    }

    // Update the image URL only when an image URL was provided.
    if (req.body.image_url !== undefined) {
      updates.image_url = req.body.image_url
    }

    if (Object.keys(updates).length === 0) {
      throw new AppError(
        'Provide a price or image URL to update',
        400
      )
    }

    const { data, error } = await supabase
      .from('fabric_prices')
      .update(updates)
      .eq('id', req.params.id)
      .select('id, name, price, image_url')
      .single()

    if (error) {
      throw new AppError(error.message, 400)
    }

    res.json({
      message: 'Fabric updated successfully',
      fabric: data
    })
  })
)



export default router