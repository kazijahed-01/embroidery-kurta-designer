import { Link } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { useCart } from '../context/CartContext'
import { useDesign } from '../context/DesignContext'
import {
  Sparkles,
  Heart,
  ShoppingBag,
  Package,
  Palette
} from 'lucide-react'
import toast from 'react-hot-toast'

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api'

// Convert a database product to the format used on the Home page.
const mapDatabaseProduct = (product) => {
  const createdAt = product.created_at
    ? new Date(product.created_at).getTime()
    : 0

  const age = Date.now() - createdAt

  return {
    ...product,
    price:
      Number(product.base_price || 0) +
      Number(product.embroidery_price || 0) +
      Number(product.customization_price || 0),
    image: Array.isArray(product.images)
      ? product.images[0] || ''
      : '',
    isPopular: Boolean(product.is_featured),
    isNew:
      createdAt > 0 &&
      age >= 0 &&
      age < 14 * 24 * 60 * 60 * 1000,
    style: product.style || 'Kurta',
    fabric: product.fabric || 'Fabric',
    category: product.category || 'Ready to Wear'
  }
}

// --------------------------------------------------
// HOME PRODUCT SECTION
// Product images and names link to product details.
// --------------------------------------------------

function HomeProductSection({
  headingId,
  title,
  products,
  delay,
  onAddToCart,
  loadingProducts,
  productsError,
  badgeLabel
}) {
  return (
    <motion.section
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ delay, duration: 0.5 }}
      className="space-y-6"
      aria-labelledby={headingId}
    >
      <div className="flex items-center justify-between">
        <h2 id={headingId} className="section-title">
          {title}
        </h2>

        <Link to="/shop" className="btn-ghost text-sm">
          View All →
        </Link>
      </div>

      {loadingProducts ? (
        <div className="card-elevated p-8 text-center font-poppins text-pink-600">
          Loading ready-to-wear products…
        </div>
      ) : productsError ? (
        <div className="card-elevated p-6 text-center">
          <p className="font-poppins text-rose-600">
            {productsError}
          </p>

          <button
            type="button"
            onClick={() => window.location.reload()}
            className="btn-primary mt-3"
          >
            Try again
          </button>
        </div>
      ) : products.length > 0 ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          {products.map((product, index) => (
            <motion.article
              key={product.id}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: delay + index * 0.08,
                duration: 0.4
              }}
              className="design-card group overflow-hidden"
            >
              {/* CLICKABLE PRODUCT IMAGE */}

              <Link
                to={`/products/${encodeURIComponent(product.id)}`}
                aria-label={`View details for ${product.name}`}
                className="relative flex aspect-[3/4] w-full items-center justify-center overflow-hidden bg-gradient-to-br from-pink-50 to-pink-100"
              >
                {product.image ? (
                  <img
                    src={product.image}
                    alt={product.name}
                    loading="lazy"
                    className="h-full w-full object-cover transition-transform duration-300 group-hover:scale-105"
                    onError={(event) => {
                      event.currentTarget.style.display = 'none'
                    }}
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

                {/* Hover overlay */}

                <div className="absolute inset-0 bg-gradient-pink-dark opacity-0 transition-opacity duration-300 group-hover:opacity-10" />

                {/* Product badge */}

                {badgeLabel && (
                  <span className="absolute top-3 left-3 rounded-full bg-white/90 px-3 py-1 text-xs font-semibold text-pink-700 shadow-sm">
                    {badgeLabel}
                  </span>
                )}
              </Link>

              {/* PRODUCT DETAILS */}

              <div className="p-4">
                <h3 className="font-playfair font-bold text-pink-800 line-clamp-1">
                  {/* CLICKABLE PRODUCT NAME */}

                  <Link
                    to={`/products/${encodeURIComponent(product.id)}`}
                    className="transition-colors hover:text-pink-600"
                  >
                    {product.name}
                  </Link>
                </h3>

                <p className="font-poppins text-sm text-pink-500">
                  {product.style} • {product.fabric}
                </p>

                <p className="font-poppins text-xs text-pink-400 line-clamp-1">
                  {product.description ||
                    product.category ||
                    'Ready to Wear'}
                </p>

                <div className="flex items-center justify-between mt-3 gap-2">
                  <span className="price-display text-lg">
                    ₹
                    {product.price.toLocaleString('en-IN', {
                      maximumFractionDigits: 2
                    })}
                  </span>

                  {/* Add to cart remains a separate button */}

                  <button
                    type="button"
                    onClick={() => onAddToCart(product)}
                    className="p-2 rounded-xl bg-pink-100 text-pink-600 hover:bg-pink-200 transition-colors"
                    aria-label={`Add ${product.name} to cart`}
                    title="Add to cart"
                  >
                    <ShoppingBag className="h-5 w-5" />
                  </button>
                </div>
              </div>
            </motion.article>
          ))}
        </div>
      ) : (
        <div className="card-elevated p-8 text-center">
          <p className="font-poppins text-pink-600">
            No active products are available yet.
          </p>

          <Link
            to="/shop"
            className="btn-primary mt-3 inline-block"
          >
            Explore Collection
          </Link>
        </div>
      )}
    </motion.section>
  )
}

// --------------------------------------------------
// HOME PAGE
// --------------------------------------------------

export function Dashboard() {
  const { user } = useAuth()

  const {
    getCartCount,
    getCartTotal,
    addProductToCart
  } = useCart()

  const { savedDesigns } = useDesign()

  const [catalogProducts, setCatalogProducts] = useState([])
  const [loadingProducts, setLoadingProducts] = useState(true)
  const [productsError, setProductsError] = useState('')

  // Load active products from the database.

  useEffect(() => {
    let cancelled = false

    const loadProducts = async () => {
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
              'Could not load products.'
          )
        }

        const rows = Array.isArray(result?.products)
          ? result.products
          : []

        if (!cancelled) {
          setCatalogProducts(rows.map(mapDatabaseProduct))
        }
      } catch (error) {
        console.error(
          'Error loading Home page products:',
          error
        )

        if (!cancelled) {
          setProductsError(
            error?.message || 'Could not load products.'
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

  // Sort featured products first.

  const sortedProducts = [...catalogProducts].sort(
    (a, b) => Number(b.isPopular) - Number(a.isPopular)
  )

  const featuredProducts = sortedProducts
    .filter((product) => product.isPopular)
    .slice(0, 4)

  const displayedFeaturedProducts =
    featuredProducts.length > 0
      ? featuredProducts
      : sortedProducts.slice(0, 4)

  const popularProducts = sortedProducts.slice(0, 4)

  const newProducts = [...catalogProducts]
    .sort((a, b) => {
      const dateA = a.created_at
        ? new Date(a.created_at).getTime()
        : 0

      const dateB = b.created_at
        ? new Date(b.created_at).getTime()
        : 0

      return dateB - dateA
    })
    .slice(0, 4)

  // Add a product to the cart.

  const handleAddToCart = async (product) => {
    if (!user) {
      toast.error('Please login to add to cart.')
      return
    }

    if (!product?.id) {
      toast.error('This product is not available yet.')
      return
    }

    try {
      const { error } = await addProductToCart(product.id)

      if (error) {
        throw error
      }

      toast.success(`${product.name} added to cart!`)
    } catch (error) {
      console.error(
        'Unable to add product to cart:',
        error
      )

      toast.error(
        error?.message ||
          'Could not add this product to cart.'
      )
    }
  }

  const cartCount = getCartCount()
  const cartTotal = getCartTotal()

  const userName = user?.name?.split(' ')[0] || 'Beautiful'

  // Dashboard statistics.

  const stats = [
    {
      label: 'Designs Created',
      value: savedDesigns.length,
      icon: '✨',
      color: 'from-pink-400 to-rose-400'
    },
    {
      label: 'Saved Favorites',
      value: savedDesigns.filter((design) => design.saved).length,
      icon: '❤️',
      color: 'from-rose-400 to-pink-500'
    },
    {
      label: 'Cart Items',
      value: cartCount,
      icon: '🛒',
      color: 'from-pink-500 to-pink-600'
    },
    {
      label: 'Total Value',
      value: `₹${cartTotal}`,
      icon: '💰',
      color: 'from-amber-400 to-orange-500'
    }
  ]

  // Dashboard quick actions.

  const quickActions = [
    {
      label: 'Design Studio',
      path: '/design-studio',
      icon: Sparkles,
      emoji: '✨',
      color: 'from-pink-400 to-rose-500',
      desc: 'Create your dream kurta'
    },
    {
      label: 'Explore Designs',
      path: '/shop',
      icon: Palette,
      emoji: '🎨',
      color: 'from-purple-400 to-pink-500',
      desc: 'Browse ready-made designs'
    },
    {
      label: 'My Collection',
      path: '/my-collection',
      icon: Heart,
      emoji: '❤️',
      color: 'from-rose-400 to-red-500',
      desc: 'View saved designs'
    },
    {
      label: 'Track Orders',
      path: '/orders',
      icon: Package,
      emoji: '📦',
      color: 'from-blue-400 to-purple-500',
      desc: 'Check order status'
    }
  ]

  return (
    <div className="space-y-8">

      {/* Welcome heading */}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <motion.h1
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="font-playfair text-3xl md:text-4xl font-bold bg-gradient-pink-dark bg-clip-text text-transparent"
          >
            Welcome back, {userName}! 👋
          </motion.h1>

          <motion.p
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ delay: 0.1 }}
            className="font-poppins text-pink-500 mt-1"
          >
            Ready to create something beautiful today? ✨
          </motion.p>
        </div>

        <motion.div
          initial={{ opacity: 0, x: 20 }}
          animate={{ opacity: 1, x: 0 }}
          transition={{ delay: 0.2 }}
          className="flex gap-3"
        >
          <Link to="/design-studio" className="btn-primary">
            <Sparkles className="w-5 h-5 mr-2" />
            Design Your Kurta
          </Link>

          <Link to="/shop" className="btn-secondary">
            Explore Collection
          </Link>
        </motion.div>
      </motion.div>

      {/* Dashboard statistics */}

      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        className="grid grid-cols-2 md:grid-cols-4 gap-4"
        role="list"
        aria-label="Statistics"
      >
        {stats.map((stat, index) => (
          <motion.div
            key={stat.label}
            initial={{ opacity: 0, scale: 0.9 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{
              delay: 0.2 + index * 0.1,
              duration: 0.4
            }}
            className="card-elevated p-6 text-center"
            role="listitem"
          >
            <span
              className="text-3xl block mb-2"
              role="img"
              aria-hidden="true"
            >
              {stat.icon}
            </span>

            <p
              className={`font-playfair text-2xl font-bold bg-gradient-to-r ${stat.color} bg-clip-text text-transparent`}
            >
              {stat.value}
            </p>

            <p className="font-poppins text-sm text-pink-500 mt-1">
              {stat.label}
            </p>
          </motion.div>
        ))}
      </motion.div>

      {/* Quick actions */}

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.2, duration: 0.5 }}
        className="space-y-6"
        aria-labelledby="quick-actions-heading"
      >
        <div className="flex items-center justify-between">
          <h2
            id="quick-actions-heading"
            className="section-title"
          >
            Quick Actions
          </h2>
        </div>

        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          {quickActions.map((action, index) => (
            <motion.div
              key={action.label}
              initial={{ opacity: 0, y: 20 }}
              animate={{ opacity: 1, y: 0 }}
              transition={{
                delay: 0.3 + index * 0.1,
                duration: 0.4
              }}
              className="card-elevated p-6 text-center group"
            >
              <Link to={action.path} className="block">
                <div
                  className={`w-16 h-16 mx-auto mb-4 rounded-2xl bg-gradient-to-br ${action.color} flex items-center justify-center text-white group-hover:scale-110 transition-transform duration-300`}
                >
                  <span
                    className="text-2xl"
                    role="img"
                    aria-hidden="true"
                  >
                    {action.emoji}
                  </span>
                </div>

                <h3 className="font-playfair font-bold text-pink-800 mb-1">
                  {action.label}
                </h3>

                <p className="font-poppins text-sm text-pink-500">
                  {action.desc}
                </p>
              </Link>
            </motion.div>
          ))}
        </div>
      </motion.section>

      {/* Featured products */}

      <HomeProductSection
        headingId="featured-heading"
        title="✨ Featured Embroidery Designs"
        products={displayedFeaturedProducts}
        delay={0.3}
        onAddToCart={handleAddToCart}
        loadingProducts={loadingProducts}
        productsError={productsError}
        badgeLabel="FEATURED"
      />

      {/* Popular products */}

      <HomeProductSection
        headingId="popular-heading"
        title="🌸 Popular Kurtas"
        products={popularProducts}
        delay={0.4}
        onAddToCart={handleAddToCart}
        loadingProducts={loadingProducts}
        productsError={productsError}
        badgeLabel="POPULAR"
      />

      {/* New products */}

      <HomeProductSection
        headingId="new-heading"
        title="🆕 New Designs"
        products={newProducts}
        delay={0.5}
        onAddToCart={handleAddToCart}
        loadingProducts={loadingProducts}
        productsError={productsError}
        badgeLabel="NEW"
      />

      {/* Recently saved designs */}

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.6, duration: 0.5 }}
        className="space-y-6"
        aria-labelledby="recent-heading"
      >
        <div className="flex items-center justify-between">
          <h2 id="recent-heading" className="section-title">
            ❤️ Recently Saved Designs
          </h2>

          <Link
            to="/my-collection"
            className="btn-ghost text-sm"
          >
            View All →
          </Link>
        </div>

        {savedDesigns.length > 0 ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {savedDesigns
              .slice(-4)
              .reverse()
              .map((design, index) => (
                <motion.article
                  key={design.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{
                    delay: 0.7 + index * 0.1,
                    duration: 0.4
                  }}
                  className="card-elevated p-4"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-16 h-16 rounded-xl bg-gradient-to-br from-pink-100 to-pink-200 flex items-center justify-center text-3xl flex-shrink-0">
                      {design.embroidery === 'Floral'
                        ? '🌸'
                        : design.embroidery === 'Paisley'
                          ? '🌿'
                          : '✨'}
                    </div>

                    <div className="flex-1 min-w-0">
                      <h3 className="font-playfair font-bold text-pink-800 truncate">
                        {design.name || 'Untitled Design'}
                      </h3>

                      <p className="font-poppins text-sm text-pink-500">
                        {design.kurtaStyle} • {design.fabric}
                      </p>

                      <p className="font-poppins text-xs text-pink-400">
                        {design.color} • {design.embroidery}
                      </p>
                    </div>
                  </div>
                </motion.article>
              ))}
          </div>
        ) : (
          <div className="card p-12 text-center">
            <span
              className="text-4xl block mb-3"
              role="img"
              aria-hidden="true"
            >
              💖
            </span>

            <h3 className="font-playfair text-xl font-bold text-pink-700 mb-2">
              No saved designs yet
            </h3>

            <p className="font-poppins text-pink-500 mb-4">
              Start creating and save your favorite designs!
            </p>

            <Link
              to="/design-studio"
              className="btn-primary inline-block"
            >
              Start Designing ✨
            </Link>
          </div>
        )}
      </motion.section>

      {/* Recent orders */}

      <motion.section
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.7, duration: 0.5 }}
        className="space-y-6"
        aria-labelledby="orders-heading"
      >
        <div className="flex items-center justify-between">
          <h2 id="orders-heading" className="section-title">
            📦 Recent Orders
          </h2>

          <Link
            to="/orders"
            className="btn-ghost text-sm"
          >
            View All →
          </Link>
        </div>

        <div className="card p-8 text-center">
          <span
            className="text-4xl block mb-3"
            role="img"
            aria-hidden="true"
          >
            📦
          </span>

          <h3 className="font-playfair text-xl font-bold text-pink-700 mb-2">
            No recent orders
          </h3>

          <p className="font-poppins text-pink-500 mb-4">
            Your orders will appear here once you shop!
          </p>

          <Link
            to="/shop"
            className="btn-primary inline-block"
          >
            Start Shopping 🛍️
          </Link>
        </div>
      </motion.section>
    </div>
  )
}