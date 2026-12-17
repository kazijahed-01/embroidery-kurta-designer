import { useEffect, useMemo, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import {
  ArrowLeft,
  Check,
  ChevronLeft,
  ChevronRight,
  LoaderCircle,
  Minus,
  Plus,
  ShieldCheck,
  ShoppingBag,
  Truck
} from 'lucide-react'
import toast from 'react-hot-toast'

import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api'

const formatPrice = (value) =>
  Number(value || 0).toLocaleString('en-IN')

export function ProductDetails() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { user } = useAuth()
  const { addProductToCart } = useCart()

  const [product, setProduct] = useState(null)
  const [loading, setLoading] = useState(true)
  const [errorMessage, setErrorMessage] = useState('')
  const [selectedImageIndex, setSelectedImageIndex] = useState(0)
  const [selectedSize, setSelectedSize] = useState('M')
  const [quantity, setQuantity] = useState(1)
  const [addingToCart, setAddingToCart] = useState(false)

  useEffect(() => {
    let cancelled = false

    const loadProduct = async () => {
      setLoading(true)
      setErrorMessage('')
      setProduct(null)
      setSelectedImageIndex(0)
      setQuantity(1)

      try {
        const response = await fetch(
          `${API_URL}/products/${encodeURIComponent(id)}`,
          {
            headers: {
              Accept: 'application/json'
            }
          }
        )

        const result = await response.json().catch(() => ({}))

        if (!response.ok) {
          throw new Error(
            result?.error ||
            result?.message ||
            'Could not load this product.'
          )
        }

        const foundProduct = result?.product

        if (!foundProduct) {
          throw new Error('This product could not be found.')
        }

        if (
          foundProduct.status &&
          foundProduct.status !== 'active'
        ) {
          throw new Error('This product is currently unavailable.')
        }

        if (!cancelled) {
          setProduct(foundProduct)

          const availableSizes = Array.isArray(foundProduct.sizes)
            ? foundProduct.sizes.filter(Boolean)
            : []

          setSelectedSize(
            availableSizes.includes('M')
              ? 'M'
              : availableSizes[0] || 'M'
          )
        }
      } catch (error) {
        console.error('Unable to load product details:', error)

        if (!cancelled) {
          setErrorMessage(
            error?.message || 'Could not load this product.'
          )
        }
      } finally {
        if (!cancelled) {
          setLoading(false)
        }
      }
    }

    if (id) {
      loadProduct()
    } else {
      setErrorMessage('A product ID was not provided.')
      setLoading(false)
    }

    return () => {
      cancelled = true
    }
  }, [id])

  const images = useMemo(() => {
    if (!Array.isArray(product?.images)) {
      return []
    }

    return product.images.filter(
      (imageUrl) =>
        typeof imageUrl === 'string' &&
        imageUrl.trim()
    )
  }, [product])

  const availableSizes = useMemo(() => {
    const sizes = Array.isArray(product?.sizes)
      ? product.sizes.filter(Boolean)
      : []

    return sizes.length
      ? sizes
      : ['S', 'M', 'L', 'XL']
  }, [product])

  const price =
    Number(product?.base_price || 0) +
    Number(product?.embroidery_price || 0) +
    Number(product?.customization_price || 0)

  const changeImage = (direction) => {
    if (images.length < 2) return

    setSelectedImageIndex((current) =>
      (current + direction + images.length) % images.length
    )
  }

  const handleAddToCart = async (goToCart = false) => {
    if (!user) {
      toast.error('Please log in to add this product to your cart.')
      return
    }

    if (!product?.id) {
      toast.error('This product is not available.')
      return
    }

    setAddingToCart(true)

    try {
      const { error } = await addProductToCart(
        product.id,
        quantity,
        selectedSize
      )

      if (error) {
        throw error
      }

      toast.success(`${product.name} added to cart!`)

      if (goToCart) {
        navigate('/cart')
      }
    } catch (error) {
      console.error('Unable to add product to cart:', error)

      toast.error(
        error?.message ||
        'Could not add this product to your cart.'
      )
    } finally {
      setAddingToCart(false)
    }
  }

  if (loading) {
    return (
      <div className="card-elevated flex min-h-72 items-center justify-center gap-3 p-8 text-pink-700">
        <LoaderCircle className="h-6 w-6 animate-spin" />
        <span>Loading product details…</span>
      </div>
    )
  }

  if (errorMessage || !product) {
    return (
      <div className="card-elevated mx-auto max-w-2xl p-8 text-center">
        <h1 className="font-playfair text-2xl font-bold text-pink-800">
          Product unavailable
        </h1>

        <p className="mt-3 text-sm text-rose-600">
          {errorMessage || 'This product could not be found.'}
        </p>

        <Link
          to="/shop"
          className="btn-primary mt-6 inline-flex items-center gap-2"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore
        </Link>
      </div>
    )
  }

  const currentImage = images[selectedImageIndex]

  return (
    <div className="mx-auto max-w-7xl space-y-6">

      {/* Back link and product category */}
      <div className="flex items-center justify-between gap-3">
        <Link
          to="/shop"
          className="inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold text-pink-700 transition hover:bg-pink-100"
        >
          <ArrowLeft className="h-4 w-4" />
          Back to Explore
        </Link>

        <span className="rounded-full bg-pink-100 px-3 py-1 text-xs font-semibold text-pink-700">
          Ready to Wear
        </span>
      </div>

      <div className="grid grid-cols-1 gap-8 lg:grid-cols-2 lg:gap-12">

        {/* Product photo gallery */}
        <section className="min-w-0">
          <div className="relative overflow-hidden rounded-3xl border border-pink-100 bg-gradient-to-br from-pink-50 to-pink-100 shadow-sm">
            <div className="aspect-[4/5] w-full">
              {currentImage ? (
                <img
                  key={currentImage}
                  src={currentImage}
                  alt={product.name}
                  className="h-full w-full object-cover"
                  onError={(event) => {
                    event.currentTarget.style.display = 'none'
                  }}
                />
              ) : (
                <div
                  className="flex h-full w-full items-center justify-center text-8xl"
                  role="img"
                  aria-label="No product image"
                >
                  👗
                </div>
              )}
            </div>

            {images.length > 1 && (
              <>
                <button
                  type="button"
                  onClick={() => changeImage(-1)}
                  aria-label="Previous product image"
                  className="absolute left-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-pink-700 shadow transition hover:bg-white"
                >
                  <ChevronLeft className="h-5 w-5" />
                </button>

                <button
                  type="button"
                  onClick={() => changeImage(1)}
                  aria-label="Next product image"
                  className="absolute right-3 top-1/2 flex h-10 w-10 -translate-y-1/2 items-center justify-center rounded-full bg-white/90 text-pink-700 shadow transition hover:bg-white"
                >
                  <ChevronRight className="h-5 w-5" />
                </button>
              </>
            )}
          </div>

          {images.length > 1 && (
            <div className="mt-3 flex gap-3 overflow-x-auto pb-1">
              {images.map((imageUrl, index) => (
                <button
                  key={`${imageUrl}-${index}`}
                  type="button"
                  onClick={() => setSelectedImageIndex(index)}
                  aria-label={`View product image ${index + 1}`}
                  aria-pressed={selectedImageIndex === index}
                  className={`h-20 w-16 flex-shrink-0 overflow-hidden rounded-xl border-2 transition sm:h-24 sm:w-20 ${
                    selectedImageIndex === index
                      ? 'border-pink-500 ring-2 ring-pink-200'
                      : 'border-pink-100 hover:border-pink-300'
                  }`}
                >
                  <img
                    src={imageUrl}
                    alt={`${product.name} view ${index + 1}`}
                    className="h-full w-full object-cover"
                    loading="lazy"
                  />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Product information */}
        <section className="min-w-0">
          <p className="text-sm font-semibold uppercase tracking-wider text-pink-500">
            Thread & Bloom Collection
          </p>

          <h1 className="mt-2 font-playfair text-3xl font-bold leading-tight text-pink-900 sm:text-4xl">
            {product.name}
          </h1>

          <div className="mt-4 flex flex-wrap gap-2">
            {product.style && (
              <span className="rounded-full bg-pink-100 px-3 py-1 text-sm text-pink-700">
                {product.style}
              </span>
            )}

            {product.fabric && (
              <span className="rounded-full bg-pink-100 px-3 py-1 text-sm text-pink-700">
                {product.fabric}
              </span>
            )}

            {product.category && (
              <span className="rounded-full bg-rose-50 px-3 py-1 text-sm text-rose-700">
                {product.category}
              </span>
            )}
          </div>

          <div className="mt-5 border-b border-pink-100 pb-5">
            <p className="font-playfair text-3xl font-bold text-pink-800">
              ₹{formatPrice(price)}
            </p>

            <p className="mt-1 text-xs text-gray-500">
              Inclusive of listed product price
            </p>
          </div>

          {/* Product description */}
          <div className="py-5">
            <h2 className="font-playfair text-lg font-bold text-pink-900">
              Product description
            </h2>

            <p className="mt-2 whitespace-pre-line text-sm leading-7 text-gray-600">
              {product.description?.trim() ||
                `Discover the ${product.name} from Thread & Bloom. This ready-to-wear piece features a ${product.style || 'classic'} style in ${product.fabric || 'carefully selected'} fabric.`}
            </p>
          </div>

          {/* Size selection */}
          <div className="border-t border-pink-100 py-5">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-semibold text-pink-900">
                Select size
              </h2>

              <span className="text-xs text-gray-500">
                Choose before adding to cart
              </span>
            </div>

            <div className="mt-3 flex flex-wrap gap-2">
              {availableSizes.map((size) => (
                <button
                  key={size}
                  type="button"
                  onClick={() => setSelectedSize(size)}
                  aria-pressed={selectedSize === size}
                  className={`min-w-12 rounded-xl border px-4 py-2.5 text-sm font-semibold transition ${
                    selectedSize === size
                      ? 'border-pink-600 bg-pink-600 text-white shadow-sm'
                      : 'border-pink-200 bg-white text-pink-800 hover:border-pink-400 hover:bg-pink-50'
                  }`}
                >
                  {size}
                </button>
              ))}
            </div>
          </div>

          {/* Quantity selection */}
          <div className="border-t border-pink-100 py-5">
            <h2 className="font-semibold text-pink-900">
              Quantity
            </h2>

            <div className="mt-3 inline-flex items-center rounded-xl border border-pink-200 bg-white">
              <button
                type="button"
                onClick={() =>
                  setQuantity((current) => Math.max(1, current - 1))
                }
                disabled={quantity <= 1 || addingToCart}
                aria-label="Decrease quantity"
                className="flex h-11 w-11 items-center justify-center text-pink-700 disabled:opacity-40"
              >
                <Minus className="h-4 w-4" />
              </button>

              <span
                className="w-10 text-center font-semibold text-pink-900"
                aria-live="polite"
              >
                {quantity}
              </span>

              <button
                type="button"
                onClick={() =>
                  setQuantity((current) => Math.min(10, current + 1))
                }
                disabled={quantity >= 10 || addingToCart}
                aria-label="Increase quantity"
                className="flex h-11 w-11 items-center justify-center text-pink-700 disabled:opacity-40"
              >
                <Plus className="h-4 w-4" />
              </button>
            </div>

            <p className="mt-2 text-xs text-gray-500">
              You can add up to 10 at a time.
            </p>
          </div>

          {/* Purchase buttons */}
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              onClick={() => handleAddToCart(false)}
              disabled={addingToCart}
              className="btn-primary inline-flex min-h-12 items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {addingToCart ? (
                <LoaderCircle className="h-5 w-5 animate-spin" />
              ) : (
                <ShoppingBag className="h-5 w-5" />
              )}

              {addingToCart ? 'Adding…' : 'Add to Cart'}
            </button>

            <button
              type="button"
              onClick={() => handleAddToCart(true)}
              disabled={addingToCart}
              className="inline-flex min-h-12 items-center justify-center gap-2 rounded-xl border border-pink-300 bg-white px-5 py-3 font-semibold text-pink-700 transition hover:bg-pink-50 disabled:cursor-not-allowed disabled:opacity-60"
            >
              Buy Now
            </button>
          </div>

          {/* Delivery and product details */}
          <div className="mt-6 grid grid-cols-1 gap-3 rounded-2xl bg-pink-50 p-4 sm:grid-cols-2">
            <div className="flex items-start gap-3">
              <Truck className="mt-0.5 h-5 w-5 flex-shrink-0 text-pink-600" />

              <div>
                <p className="text-sm font-semibold text-pink-900">
                  Delivery
                </p>

                <p className="mt-1 text-xs leading-5 text-gray-600">
                  Delivery details are confirmed during checkout.
                </p>
              </div>
            </div>

            <div className="flex items-start gap-3">
              <ShieldCheck className="mt-0.5 h-5 w-5 flex-shrink-0 text-pink-600" />

              <div>
                <p className="text-sm font-semibold text-pink-900">
                  Ready-to-wear item
                </p>

                <p className="mt-1 inline-flex items-center gap-1 text-xs leading-5 text-gray-600">
                  <Check className="h-3.5 w-3.5 text-pink-600" />
                  Sold as listed in the collection.
                </p>
              </div>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}