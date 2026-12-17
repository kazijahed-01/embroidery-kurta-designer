import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { motion, AnimatePresence } from 'framer-motion'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import {
  Filter,
  ShoppingBag,
  Heart,
  Grid,
  List
} from 'lucide-react'
import toast from 'react-hot-toast'

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api'

const categories = [
  'All',
  'Contemporary'
]

const styles = [
  'All',
  'Straight Kurta',
  'Anarkali',
  'A-Line',
  'Short Kurti',
  'Long Kurta',
  'Western Kurti'
]

const fabrics = [
  'All',
  'Cotton',
  'Silk',
  'Linen',
  'Chanderi',
  'Rayon'
]

const priceRanges = [
  'All',
  'Under ₹1000',
  '₹1000 - ₹1500',
  '₹1500 - ₹2000',
  'Above ₹2000'
]

// Convert a database product into the format used by Shop.
function mapDatabaseProduct(product) {
  const basePrice = Number(product.base_price || 0)
  const embroideryPrice = Number(product.embroidery_price || 0)
  const customizationPrice = Number(
    product.customization_price || 0
  )

  const createdAt = product.created_at
    ? new Date(product.created_at).getTime()
    : 0

  const age = Date.now() - createdAt

  const isRecent =
    createdAt > 0 &&
    age >= 0 &&
    age < 14 * 24 * 60 * 60 * 1000

  return {
    ...product,

    // Calculate the displayed product price.
    price:
      basePrice +
      embroideryPrice +
      customizationPrice,

    // Use the first product image, if available.
    image: Array.isArray(product.images)
      ? product.images[0] || ''
      : '',

    // Fall back to Contemporary if no category is saved.
    category: product.category || 'Contemporary',

    isNew: isRecent,
    isPopular: Boolean(product.is_featured),
    description: product.description || ''
  }
}

function readWishlist() {
  try {
    const saved = localStorage.getItem('wishlist')

    if (!saved) return []

    const parsed = JSON.parse(saved)

    if (!Array.isArray(parsed)) return []

    return parsed.map(String).filter(Boolean)
  } catch {
    return []
  }
}

function writeWishlist(wishlist) {
  try {
    localStorage.setItem(
      'wishlist',
      JSON.stringify(wishlist)
    )

    window.dispatchEvent(
      new CustomEvent('wishlistUpdated', {
        detail: wishlist
      })
    )
  } catch (error) {
    console.error('Unable to save wishlist:', error)
    toast.error('Unable to update wishlist.')
  }
}

export function Shop() {
  const { addProductToCart } = useCart()
  const { user } = useAuth()

  const [viewMode, setViewMode] = useState('grid')
  const [selectedCategory, setSelectedCategory] = useState('All')
  const [selectedStyle, setSelectedStyle] = useState('All')
  const [selectedFabric, setSelectedFabric] = useState('All')
  const [priceRange, setPriceRange] = useState('All')
  const [sortBy, setSortBy] = useState('popular')
  const [showFilters, setShowFilters] = useState(false)

  const [wishlist, setWishlist] = useState(readWishlist)

  // Products are loaded from the database API.
  const [catalogProducts, setCatalogProducts] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [productsError, setProductsError] = useState('')

  // ------------------------------------------------
  // LOAD ACTIVE PRODUCTS FROM THE DATABASE
  // ------------------------------------------------

  useEffect(() => {
    let cancelled = false

    async function loadProducts() {
      setLoadingProducts(true)
      setProductsError('')

      try {
        const response = await fetch(
          `${API_URL}/products?status=active&limit=100`
        )

        const result = await response.json().catch(() => ({}))

        if (!response.ok) {
          throw new Error(
            result?.error ||
            result?.message ||
            'Unable to load products.'
          )
        }

        const rows = Array.isArray(result?.products)
          ? result.products
          : []

        if (!cancelled) {
          setCatalogProducts(
            rows.map(mapDatabaseProduct)
          )
        }
      } catch (error) {
        console.error(
          'Error loading ready-made products:',
          error
        )

        if (!cancelled) {
          setProductsError(
            error?.message ||
            'Unable to load products.'
          )

          setCatalogProducts([])
        }
      } finally {
        if (!cancelled) {
          setLoadingProducts(false)
        }
      }
    }

    loadProducts()

    return () => {
      cancelled = true
    }
  }, [])

  // ------------------------------------------------
  // KEEP WISHLIST IN SYNC
  // ------------------------------------------------

  useEffect(() => {
    const handleWishlistUpdated = (event) => {
      const updatedWishlist = Array.isArray(event.detail)
        ? event.detail.map(String).filter(Boolean)
        : readWishlist()

      setWishlist(updatedWishlist)
    }

    const handleStorage = (event) => {
      if (event.key === 'wishlist') {
        setWishlist(readWishlist())
      }
    }

    window.addEventListener(
      'wishlistUpdated',
      handleWishlistUpdated
    )

    window.addEventListener(
      'storage',
      handleStorage
    )

    return () => {
      window.removeEventListener(
        'wishlistUpdated',
        handleWishlistUpdated
      )

      window.removeEventListener(
        'storage',
        handleStorage
      )
    }
  }, [])

  // ------------------------------------------------
  // FILTER AND SORT PRODUCTS
  // ------------------------------------------------

  const filteredProducts = useMemo(() => {
    let result = [...catalogProducts]

    if (selectedCategory !== 'All') {
      result = result.filter(
        (product) =>
          product.category === selectedCategory
      )
    }

    if (selectedStyle !== 'All') {
      result = result.filter(
        (product) =>
          product.style === selectedStyle
      )
    }

    if (selectedFabric !== 'All') {
      result = result.filter(
        (product) =>
          product.fabric === selectedFabric
      )
    }

    if (priceRange !== 'All') {
      result = result.filter((product) => {
        switch (priceRange) {
          case 'Under ₹1000':
            return product.price < 1000

          case '₹1000 - ₹1500':
            return (
              product.price >= 1000 &&
              product.price <= 1500
            )

          case '₹1500 - ₹2000':
            return (
              product.price > 1500 &&
              product.price <= 2000
            )

          case 'Above ₹2000':
            return product.price > 2000

          default:
            return true
        }
      })
    }

    switch (sortBy) {
      case 'price-low':
        return result.sort(
          (a, b) => a.price - b.price
        )

      case 'price-high':
        return result.sort(
          (a, b) => b.price - a.price
        )

      case 'newest':
        return result.sort(
          (a, b) =>
            new Date(b.created_at || 0) -
            new Date(a.created_at || 0)
        )

      case 'popular':
      default:
        return result.sort(
          (a, b) =>
            Number(b.isPopular) -
            Number(a.isPopular)
        )
    }
  }, [
    catalogProducts,
    selectedCategory,
    selectedStyle,
    selectedFabric,
    priceRange,
    sortBy
  ])

  // ------------------------------------------------
  // ADD OR REMOVE A PRODUCT FROM WISHLIST
  // ------------------------------------------------

  const toggleWishlist = (productId) => {
    const normalizedId = String(productId)

    setWishlist((previous) => {
      const updated = previous.includes(normalizedId)
        ? previous.filter(
            (id) => id !== normalizedId
          )
        : [...previous, normalizedId]

      writeWishlist(updated)

      toast.success(
        previous.includes(normalizedId)
          ? 'Removed from wishlist.'
          : 'Added to wishlist!'
      )

      return updated
    })
  }

  // ------------------------------------------------
  // ADD A PRODUCT TO THE CART
  // ------------------------------------------------

  const handleAddToCart = async (product) => {
    if (!user) {
      toast.error('Please login to add to cart.')
      return
    }

    if (!product?.id) {
      toast.error('This product is unavailable.')
      return
    }

    try {
      const { error } = await addProductToCart(
        product.id
      )

      if (error) {
        throw error
      }

      toast.success(
        `${product.name} added to cart!`
      )
    } catch (error) {
      console.error(
        'Unable to add product to cart:',
        error
      )

      toast.error(
        error?.message ||
        'Could not add this product to your cart.'
      )
    }
  }

  // ------------------------------------------------
  // SHOP PAGE
  // ------------------------------------------------

  return (
    <div className="max-w-7xl mx-auto">

      {/* Heading */}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="mb-8 flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
      >
        <div>
          <h1 className="font-playfair text-3xl font-bold bg-gradient-pink-dark bg-clip-text text-transparent md:text-4xl">
            Explore Collection 🛍️
          </h1>

          <p className="font-poppins mt-1 text-pink-500">
            Discover our ready-to-wear collection.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() =>
              setShowFilters((previous) => !previous)
            }
            className="btn-secondary flex items-center gap-2"
          >
            <Filter className="h-4 w-4" />
            Filters
          </button>

          <div
            className="flex gap-1 rounded-xl bg-pink-50 p-1"
            role="group"
            aria-label="View mode"
          >
            <button
              type="button"
              onClick={() => setViewMode('grid')}
              className={`rounded-lg p-2 ${
                viewMode === 'grid'
                  ? 'bg-white text-pink-600 shadow-sm'
                  : 'text-pink-400 hover:text-pink-600'
              }`}
              aria-label="Grid view"
            >
              <Grid className="h-5 w-5" />
            </button>

            <button
              type="button"
              onClick={() => setViewMode('list')}
              className={`rounded-lg p-2 ${
                viewMode === 'list'
                  ? 'bg-white text-pink-600 shadow-sm'
                  : 'text-pink-400 hover:text-pink-600'
              }`}
              aria-label="List view"
            >
              <List className="h-5 w-5" />
            </button>
          </div>
        </div>
      </motion.div>

      {/* Filters */}

      <AnimatePresence>
        {showFilters && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: 'auto' }}
            exit={{ opacity: 0, height: 0 }}
            className="card-elevated mb-6 overflow-hidden p-6"
          >
            <div className="mb-4 flex items-center justify-between">
              <h2 className="font-playfair text-xl font-bold text-pink-800">
                Filters
              </h2>

              <button
                type="button"
                onClick={() => {
                  setSelectedCategory('All')
                  setSelectedStyle('All')
                  setSelectedFabric('All')
                  setPriceRange('All')
                  setSortBy('popular')
                }}
                className="text-sm text-pink-500 hover:text-pink-700"
              >
                Clear All
              </button>
            </div>

            <div className="grid grid-cols-2 gap-4 md:grid-cols-4">
              <div>
                <label className="input-label">
                  Category
                </label>

                <select
                  value={selectedCategory}
                  onChange={(event) =>
                    setSelectedCategory(event.target.value)
                  }
                  className="input-field"
                >
                  {categories.map((category) => (
                    <option key={category} value={category}>
                      {category}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="input-label">
                  Style
                </label>

                <select
                  value={selectedStyle}
                  onChange={(event) =>
                    setSelectedStyle(event.target.value)
                  }
                  className="input-field"
                >
                  {styles.map((style) => (
                    <option key={style} value={style}>
                      {style}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="input-label">
                  Fabric
                </label>

                <select
                  value={selectedFabric}
                  onChange={(event) =>
                    setSelectedFabric(event.target.value)
                  }
                  className="input-field"
                >
                  {fabrics.map((fabric) => (
                    <option key={fabric} value={fabric}>
                      {fabric}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="input-label">
                  Price Range
                </label>

                <select
                  value={priceRange}
                  onChange={(event) =>
                    setPriceRange(event.target.value)
                  }
                  className="input-field"
                >
                  {priceRanges.map((range) => (
                    <option key={range} value={range}>
                      {range}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            <div className="mt-4">
              <label className="input-label">
                Sort By
              </label>

              <select
                value={sortBy}
                onChange={(event) =>
                  setSortBy(event.target.value)
                }
                className="input-field max-w-xs"
              >
                <option value="popular">
                  Featured First
                </option>
                <option value="price-low">
                  Price: Low to High
                </option>
                <option value="price-high">
                  Price: High to Low
                </option>
                <option value="newest">
                  Newest First
                </option>
              </select>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Product count */}

      <div className="mb-4 flex items-center justify-between text-sm text-pink-500">
        <span>
          {loadingProducts
            ? 'Loading products…'
            : `${filteredProducts.length} products found`}
        </span>
      </div>

      {/* Loading state */}

      {loadingProducts && (
        <div className="card-elevated mb-4 p-8 text-center text-pink-600">
          Loading ready-to-wear products…
        </div>
      )}

      {/* Error state */}

      {productsError && !loadingProducts && (
        <div className="card-elevated mb-4 p-6 text-center">
          <p className="text-rose-600">
            {productsError}
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-primary mt-3"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Product cards */}

      {!loadingProducts && !productsError && (
        <AnimatePresence mode="popLayout">
          <motion.div
            key={viewMode}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -20 }}
            transition={{ duration: 0.3 }}
            className={
              viewMode === 'grid'
                ? 'grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4'
                : 'space-y-4'
            }
          >
            {filteredProducts.map((product, index) => (
              <motion.article
                key={product.id}
                initial={{ opacity: 0, y: 20 }}
                animate={{ opacity: 1, y: 0 }}
                transition={{
                  delay: index * 0.03,
                  duration: 0.3
                }}
                className={
                  viewMode === 'grid'
                    ? 'design-card group'
                    : 'design-card group flex flex-col md:flex-row'
                }
              >
                {/* Product image */}

                <div
                  className={
                    viewMode === 'grid'
                      ? 'relative aspect-[3/4]'
                      : 'relative h-64 w-48 flex-shrink-0 md:h-80 md:w-64'
                  }
                >
                  <div className="absolute inset-0 flex items-center justify-center overflow-hidden bg-gradient-to-br from-pink-50 to-pink-100">

                    {/* Clicking the image opens the product details page. */}

                    <Link
                      to={`/products/${product.id}`}
                      className="flex h-full w-full items-center justify-center"
                      aria-label={`View details for ${product.name}`}
                    >
                      {product.image ? (
                        <img
                          src={product.image}
                          alt={product.name}
                          loading="lazy"
                          className="h-full w-full object-cover"
                        />
                      ) : (
                        <span
                          className="text-6xl"
                          role="img"
                          aria-label="Product image not uploaded"
                        >
                          👗
                        </span>
                      )}
                    </Link>

                  </div>

                  {/* Product badges */}

                  <div className="absolute left-3 top-3 flex flex-col gap-1">
                    {product.isNew && (
                      <span className="badge badge-rose">
                        NEW
                      </span>
                    )}

                    {product.isPopular && (
                      <span className="badge badge-pink">
                        FEATURED
                      </span>
                    )}
                  </div>

                  {/* Wishlist button */}

                  <div className="absolute right-3 top-3">
                    <motion.button
                      type="button"
                      onClick={() =>
                        toggleWishlist(product.id)
                      }
                      whileHover={{ scale: 1.1 }}
                      className={`rounded-full bg-white/90 p-2 shadow-lg backdrop-blur-sm ${
                        wishlist.includes(String(product.id))
                          ? 'text-rose-500'
                          : 'text-pink-400 hover:text-rose-500'
                      }`}
                      aria-label={
                        wishlist.includes(String(product.id))
                          ? 'Remove from wishlist'
                          : 'Add to wishlist'
                      }
                    >
                      <Heart
                        className={`h-5 w-5 ${
                          wishlist.includes(String(product.id))
                            ? 'fill-current'
                            : ''
                        }`}
                      />
                    </motion.button>
                  </div>
                </div>

                {/* Product details */}

                <div
                  className={
                    viewMode === 'grid'
                      ? 'p-4'
                      : 'flex flex-1 flex-col justify-between p-4'
                  }
                >
                  <div>
                    <h3 className="font-playfair font-bold text-pink-800 line-clamp-1">
                      <Link
                        to={`/products/${product.id}`}
                        className="transition-colors hover:text-pink-600"
                      >
                        {product.name}
                      </Link>
                    </h3>

                    <div className="mt-2 flex flex-wrap gap-1">
                      {product.style && (
                        <span className="badge badge-pink">
                          {product.style}
                        </span>
                      )}

                      {product.fabric && (
                        <span className="badge badge-pink">
                          {product.fabric}
                        </span>
                      )}
                    </div>

                    <div className="mt-2">
                      <span className="badge badge-rose">
                        Ready to Wear
                      </span>
                    </div>
                  </div>

                  {product.description && (
                    <p className="mt-3 line-clamp-2 text-sm text-gray-600">
                      {product.description}
                    </p>
                  )}

                  <div className="mt-4 flex items-center justify-between gap-3">
                    <span className="price-display text-xl">
                      ₹{product.price.toLocaleString('en-IN', {
                        maximumFractionDigits: 2
                      })}
                    </span>

                    <motion.button
                      type="button"
                      onClick={() =>
                        handleAddToCart(product)
                      }
                      className="btn-primary flex items-center px-4 py-2 text-sm"
                      whileHover={{ scale: 1.02 }}
                      whileTap={{ scale: 0.98 }}
                    >
                      <ShoppingBag className="mr-1 h-4 w-4" />
                      Add to Cart
                    </motion.button>
                  </div>
                </div>
              </motion.article>
            ))}
          </motion.div>
        </AnimatePresence>
      )}

      {/* Empty state */}

      {!loadingProducts &&
        !productsError &&
        filteredProducts.length === 0 && (
          <div className="card p-16 text-center">
            <span
              className="mb-3 block text-4xl"
              role="img"
              aria-hidden="true"
            >
              🔍
            </span>

            <h3 className="font-playfair mb-2 text-xl font-bold text-pink-700">
              No products available
            </h3>

            <p className="mb-4 text-pink-500">
              Active products published by the admin will
              appear here.
            </p>

            <button
              type="button"
              onClick={() => {
                setSelectedCategory('All')
                setSelectedStyle('All')
                setSelectedFabric('All')
                setPriceRange('All')
                setSortBy('popular')
              }}
              className="btn-primary"
            >
              Clear Filters
            </button>
          </div>
        )}
    </div>
  )
}