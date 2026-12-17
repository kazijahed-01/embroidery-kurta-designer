import {
  useState,
  useEffect,
  useCallback,
  useMemo
} from 'react'

import {
  Plus,
  Search,
  Edit,
  Trash2,
  RefreshCw,
  X,
  Image as ImageIcon
} from 'lucide-react'

import toast from 'react-hot-toast'
import { supabase } from '../lib/supabase'
import { useAuth } from '../context/AuthContext'

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api'

const PRODUCT_BUCKET = 'product-images'
const MAX_IMAGE_BYTES = 5 * 1024 * 1024

const styles = [
  'Straight Kurta',
  'Anarkali',
  'A-Line',
  'Short Kurti',
  'Long Kurta',
  'Western Kurti'
]

const fabrics = [
  'Cotton',
  'Silk',
  'Linen',
  'Chanderi',
  'Rayon'
]

const sizes = ['XS', 'S', 'M', 'L', 'XL', 'XXL', '3XL']

const colors = [
  'Pink',
  'Black',
  'White',
  'Maroon',
  'Green',
  'Blue',
  'Yellow',
  'Purple',
  'Orange',
  'Peach',
  'Teal',
  'Gold'
]

const emptyForm = () => ({
  name: '',
  description: '',
  style: 'Straight Kurta',
  fabric: 'Cotton',
  price: '',
  status: 'active',
  is_featured: false,
  colors: ['Pink'],
  sizes: ['S', 'M', 'L', 'XL'],
  images: []
})

function sellingPrice(product) {
  return (
    Number(product?.base_price || 0) +
    Number(product?.embroidery_price || 0) +
    Number(product?.customization_price || 0)
  )
}

function isHttpImage(value) {
  return (
    typeof value === 'string' &&
    /^https?:\/\//i.test(value)
  )
}

async function getAccessToken() {
  const { data, error } =
    await supabase.auth.getSession()

  if (error) throw error

  const token = data?.session?.access_token

  if (!token) {
    throw new Error(
      'Your session has expired. Please log in again.'
    )
  }

  return token
}

async function apiRequest(
  path,
  { method = 'GET', body } = {}
) {
  const token = await getAccessToken()

  const response = await fetch(`${API_URL}${path}`, {
    method,
    headers: {
      Authorization: `Bearer ${token}`,
      ...(body
        ? { 'Content-Type': 'application/json' }
        : {})
    },
    ...(body
      ? { body: JSON.stringify(body) }
      : {})
  })

  const result = await response.json().catch(() => ({}))

  if (!response.ok) {
    const validationMessage = result?.errors
      ?.map((item) => item.msg)
      .filter(Boolean)
      .join(', ')

    throw new Error(
      validationMessage ||
      result?.error ||
      result?.message ||
      'The request failed.'
    )
  }

  return result
}

export function AdminProducts() {
  const { isAdmin } = useAuth()

  const [products, setProducts] = useState([])
  const [loading, setLoading] = useState(true)
  const [refreshing, setRefreshing] = useState(false)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')

  const [showModal, setShowModal] = useState(false)
  const [editingProduct, setEditingProduct] = useState(null)

  const [formData, setFormData] = useState(emptyForm)
  const [newFiles, setNewFiles] = useState([])
  const [errorMessage, setErrorMessage] = useState('')

  // --------------------------------------------------
  // LOAD PRODUCTS FROM THE BACKEND DATABASE
  // --------------------------------------------------

  const loadProducts = useCallback(
    async (isRefresh = false) => {
      try {
        if (isRefresh) {
          setRefreshing(true)
        } else {
          setLoading(true)
        }

        setErrorMessage('')

        const result = await apiRequest(
          '/products?limit=100'
        )

        setProducts(
          Array.isArray(result?.products)
            ? result.products
            : []
        )
      } catch (error) {
        console.error('Unable to load products:', error)

        setErrorMessage(
          error?.message || 'Unable to load products.'
        )

        toast.error(
          error?.message || 'Unable to load products.'
        )
      } finally {
        setLoading(false)
        setRefreshing(false)
      }
    },
    []
  )

  useEffect(() => {
    loadProducts()
  }, [loadProducts])

  // --------------------------------------------------
  // SEARCH AND FILTER PRODUCTS
  // --------------------------------------------------

  const filteredProducts = useMemo(() => {
    const search = searchQuery.trim().toLowerCase()

    return products.filter((product) => {
      const matchesSearch =
        !search ||
        String(product.name || '')
          .toLowerCase()
          .includes(search) ||
        String(product.style || '')
          .toLowerCase()
          .includes(search) ||
        String(product.fabric || '')
          .toLowerCase()
          .includes(search)

      const matchesStatus =
        statusFilter === 'all' ||
        product.status === statusFilter

      return matchesSearch && matchesStatus
    })
  }, [products, searchQuery, statusFilter])

  // --------------------------------------------------
  // OPEN THE ADD PRODUCT FORM
  // --------------------------------------------------

  const openNewProduct = () => {
    setEditingProduct(null)
    setFormData(emptyForm())
    setNewFiles([])
    setErrorMessage('')
    setShowModal(true)
  }

  // --------------------------------------------------
  // OPEN THE EDIT PRODUCT FORM
  // --------------------------------------------------

  const openEditProduct = (product) => {
    setEditingProduct(product)

    setFormData({
      ...emptyForm(),

      name: product.name || '',
      description: product.description || '',
      style: product.style || styles[0],
      fabric: product.fabric || fabrics[0],

      price: String(sellingPrice(product)),

      status: product.status || 'active',
      is_featured: Boolean(product.is_featured),

      colors: Array.isArray(product.colors)
        ? product.colors
        : [],

      sizes:
        Array.isArray(product.sizes) &&
        product.sizes.length > 0
          ? product.sizes
          : ['S', 'M', 'L', 'XL'],

      images: Array.isArray(product.images)
        ? product.images
        : []
    })

    setNewFiles([])
    setErrorMessage('')
    setShowModal(true)
  }

  // --------------------------------------------------
  // UPDATE COLORS AND SIZES
  // --------------------------------------------------

  const toggleArrayValue = (
    field,
    value,
    checked
  ) => {
    setFormData((previous) => {
      const currentValues = previous[field]

      return {
        ...previous,

        [field]: checked
          ? currentValues.includes(value)
            ? currentValues
            : [...currentValues, value]
          : currentValues.filter(
              (item) => item !== value
            )
      }
    })
  }

  // --------------------------------------------------
  // REMOVE AN EXISTING IMAGE FROM THE PRODUCT
  // --------------------------------------------------

  const removeExistingImage = (url) => {
    setFormData((previous) => ({
      ...previous,
      images: previous.images.filter(
        (image) => image !== url
      )
    }))
  }

  // --------------------------------------------------
  // UPLOAD PRODUCT IMAGES TO SUPABASE STORAGE
  // --------------------------------------------------

  const uploadSelectedImages = async () => {
    const uploadedUrls = []

    for (const file of newFiles) {
      const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/webp'
      ]

      if (!allowedTypes.includes(file.type)) {
        throw new Error(
          `${file.name}: please use JPEG, PNG, or WebP.`
        )
      }

      if (file.size > MAX_IMAGE_BYTES) {
        throw new Error(
          `${file.name} is larger than 5 MB.`
        )
      }

      const safeName = file.name.replace(
        /[^a-zA-Z0-9._-]/g,
        '-'
      )

      const uniqueId =
        globalThis.crypto?.randomUUID
          ? globalThis.crypto.randomUUID()
          : `${Date.now()}-${Math.random()
              .toString(36)
              .slice(2)}`

      const storagePath = `${uniqueId}-${safeName}`

      const { error } = await supabase.storage
        .from(PRODUCT_BUCKET)
        .upload(storagePath, file, {
          contentType: file.type,
          upsert: false
        })

      if (error) throw error

      const { data } = supabase.storage
        .from(PRODUCT_BUCKET)
        .getPublicUrl(storagePath)

      if (data?.publicUrl) {
        uploadedUrls.push(data.publicUrl)
      }
    }

    return uploadedUrls
  }

  // --------------------------------------------------
  // SAVE A NEW PRODUCT OR UPDATE AN EXISTING PRODUCT
  // --------------------------------------------------

  const handleSave = async (event) => {
    event.preventDefault()

    if (saving) return

    if (!isAdmin) {
      toast.error(
        'Admin access is required to manage products.'
      )
      return
    }

    if (!formData.name.trim()) {
      toast.error('Please enter a product name.')
      return
    }

    if (!formData.style || !formData.fabric) {
      toast.error('Please choose a style and fabric.')
      return
    }

    if (
      formData.price === '' ||
      !Number.isFinite(Number(formData.price)) ||
      Number(formData.price) < 0
    ) {
      toast.error('Please enter a valid selling price.')
      return
    }

    if (formData.sizes.length === 0) {
      toast.error('Please select at least one size.')
      return
    }

    if (
      formData.images.length + newFiles.length === 0
    ) {
      toast.error(
        'Please upload at least one product image.'
      )
      return
    }

    setSaving(true)
    setErrorMessage('')

    try {
      const uploadedImages =
        await uploadSelectedImages()

      // Ready-made products have a fixed selling price.
      // Store the amount in base_price and keep the
      // embroidery/customization charges at zero.
      const productPayload = {
        name: formData.name.trim(),

        description:
          formData.description.trim() || null,

        style: formData.style,
        fabric: formData.fabric,

        base_price: Number(formData.price),
        embroidery_price: 0,
        customization_price: 0,

        colors: formData.colors,
        sizes: formData.sizes,

        images: [
          ...formData.images,
          ...uploadedImages
        ],

        status: formData.status,
        is_featured: Boolean(formData.is_featured)
      }

      if (editingProduct) {
        await apiRequest(
          `/products/${editingProduct.id}`,
          {
            method: 'PUT',
            body: productPayload
          }
        )

        toast.success(
          'Product updated successfully.'
        )
      } else {
        await apiRequest('/products', {
          method: 'POST',
          body: productPayload
        })

        toast.success(
          'Product added successfully.'
        )
      }

      setShowModal(false)
      setEditingProduct(null)
      setNewFiles([])
      setFormData(emptyForm())

      await loadProducts(true)
    } catch (error) {
      console.error('Unable to save product:', error)

      setErrorMessage(
        error?.message || 'Unable to save product.'
      )

      toast.error(
        error?.message || 'Unable to save product.'
      )
    } finally {
      setSaving(false)
    }
  }

  // --------------------------------------------------
  // DELETE A PRODUCT FROM THE DATABASE
  // --------------------------------------------------

  const handleDelete = async (product) => {
    if (!isAdmin) {
      toast.error('Admin access is required.')
      return
    }

    const confirmed = window.confirm(
      `Delete "${product.name}"? This action cannot be undone.`
    )

    if (!confirmed) return

    setDeletingId(product.id)

    try {
      await apiRequest(
        `/products/${product.id}`,
        { method: 'DELETE' }
      )

      setProducts((previous) =>
        previous.filter(
          (item) => item.id !== product.id
        )
      )

      toast.success('Product deleted.')
    } catch (error) {
      console.error('Unable to delete product:', error)

      toast.error(
        error?.message || 'Unable to delete product.'
      )
    } finally {
      setDeletingId(null)
    }
  }

  // --------------------------------------------------
  // CHECK ADMIN PERMISSIONS
  // --------------------------------------------------

  if (!isAdmin) {
    return (
      <div className="card-elevated p-8 text-center">
        <h1 className="font-playfair text-2xl font-bold text-pink-800">
          Admin access required
        </h1>

        <p className="mt-2 text-sm text-pink-600">
          Please log in with an administrator account
          to manage products.
        </p>
      </div>
    )
  }

  // --------------------------------------------------
  // ADMIN PRODUCTS PAGE
  // --------------------------------------------------

  return (
    <div className="space-y-6">

      {/* Page heading */}

      <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
        <div>
          <h1 className="font-playfair text-3xl font-bold bg-gradient-pink-dark bg-clip-text text-transparent md:text-4xl">
            Products 👗
          </h1>

          <p className="mt-1 font-poppins text-pink-500">
            Manage ready-made products customers can order.
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => loadProducts(true)}
            className="btn-secondary flex items-center gap-2"
            disabled={refreshing}
          >
            <RefreshCw
              className={`h-4 w-4 ${
                refreshing ? 'animate-spin' : ''
              }`}
            />
            Refresh
          </button>

          <button
            type="button"
            onClick={openNewProduct}
            className="btn-primary flex items-center gap-2"
          >
            <Plus className="h-4 w-4" />
            Add Product
          </button>
        </div>
      </div>

      {/* Search and status filter */}

      <div className="card-elevated flex flex-col gap-3 p-4 md:flex-row">
        <div className="relative max-w-xl flex-1">
          <Search className="absolute left-3 top-1/2 h-5 w-5 -translate-y-1/2 text-pink-400" />

          <input
            className="input-field pl-10"
            value={searchQuery}
            onChange={(event) =>
              setSearchQuery(event.target.value)
            }
            placeholder="Search products, styles, or fabrics..."
          />
        </div>

        <select
          className="input-field max-w-xs"
          value={statusFilter}
          onChange={(event) =>
            setStatusFilter(event.target.value)
          }
        >
          <option value="all">All statuses</option>
          <option value="active">
            Active — visible to customers
          </option>
          <option value="draft">Draft</option>
          <option value="archived">Archived</option>
        </select>
      </div>

      {/* Errors */}

      {errorMessage && !showModal && (
        <div className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700">
          {errorMessage}
        </div>
      )}

      {/* Products table */}

      <div className="card-elevated overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-pink-600">
            Loading products…
          </div>
        ) : filteredProducts.length === 0 ? (
          <div className="p-12 text-center">
            <ImageIcon className="mx-auto mb-3 h-10 w-10 text-pink-300" />

            <p className="font-playfair text-xl font-bold text-pink-800">
              No products found
            </p>

            <p className="mt-1 text-sm text-pink-500">
              Add a ready-made product with a photo
              to start your collection.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="admin-table w-full">
              <thead>
                <tr>
                  <th>Product</th>
                  <th>Style</th>
                  <th>Fabric</th>
                  <th>Selling Price</th>
                  <th>Sizes</th>
                  <th>Status</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredProducts.map((product) => {
                  const firstImage =
                    Array.isArray(product.images)
                      ? product.images[0]
                      : null

                  return (
                    <tr key={product.id}>
                      <td>
                        <div className="flex min-w-[220px] items-center gap-3">
                          {isHttpImage(firstImage) ? (
                            <img
                              src={firstImage}
                              alt={product.name}
                              className="h-14 w-12 rounded-lg object-cover"
                            />
                          ) : (
                            <div className="flex h-14 w-12 items-center justify-center rounded-lg bg-pink-50">
                              <ImageIcon className="h-5 w-5 text-pink-300" />
                            </div>
                          )}

                          <div>
                            <p className="font-playfair font-bold text-pink-800">
                              {product.name}
                            </p>

                            <p className="max-w-xs truncate text-xs text-gray-500">
                              {product.description ||
                                'Ready-to-wear product'}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td>{product.style}</td>
                      <td>{product.fabric}</td>

                      <td className="font-bold text-pink-700">
                        ₹{sellingPrice(product).toLocaleString(
                          'en-IN',
                          { maximumFractionDigits: 2 }
                        )}
                      </td>

                      <td>
                        {Array.isArray(product.sizes)
                          ? product.sizes.join(', ')
                          : '—'}
                      </td>

                      <td>
                        <span
                          className={`rounded-full px-3 py-1 text-xs ${
                            product.status === 'active'
                              ? 'bg-green-100 text-green-700'
                              : product.status === 'draft'
                                ? 'bg-yellow-100 text-yellow-700'
                                : 'bg-gray-100 text-gray-600'
                          }`}
                        >
                          {product.status || 'active'}
                        </span>
                      </td>

                      <td>
                        <div className="flex items-center gap-1">
                          <button
                            type="button"
                            onClick={() =>
                              openEditProduct(product)
                            }
                            className="rounded-lg p-2 text-pink-500 hover:bg-pink-100"
                            aria-label={`Edit ${product.name}`}
                          >
                            <Edit className="h-4 w-4" />
                          </button>

                          <button
                            type="button"
                            disabled={
                              deletingId === product.id
                            }
                            onClick={() =>
                              handleDelete(product)
                            }
                            className="rounded-lg p-2 text-rose-500 hover:bg-rose-100 disabled:opacity-50"
                            aria-label={`Delete ${product.name}`}
                          >
                            <Trash2 className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Add / Edit product modal */}

      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4 backdrop-blur-sm"
          onClick={() => {
            if (!saving) setShowModal(false)
          }}
        >
          <div
            className="relative max-h-[92vh] w-full max-w-3xl overflow-y-auto rounded-3xl bg-white shadow-2xl"
            onClick={(event) => event.stopPropagation()}
          >

            {/* Modal heading */}

            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-pink-100 bg-white p-5">
              <div>
                <h2 className="font-playfair text-2xl font-bold text-pink-800">
                  {editingProduct
                    ? 'Edit ready-made product'
                    : 'Add ready-made product'}
                </h2>

                <p className="mt-1 text-sm text-pink-500">
                  Customers purchase this product as listed.
                </p>
              </div>

              <button
                type="button"
                disabled={saving}
                onClick={() => setShowModal(false)}
                className="rounded-lg p-2 text-pink-500 hover:bg-pink-50"
                aria-label="Close"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            {/* Product form */}

            <form
              onSubmit={handleSave}
              className="space-y-5 p-5"
            >
              {errorMessage && (
                <div className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-sm text-rose-700">
                  {errorMessage}
                </div>
              )}

              <div className="grid gap-4 md:grid-cols-2">

                <div className="md:col-span-2">
                  <label
                    className="input-label"
                    htmlFor="product-name"
                  >
                    Product Name *
                  </label>

                  <input
                    id="product-name"
                    className="input-field"
                    required
                    maxLength={120}
                    value={formData.name}
                    onChange={(event) =>
                      setFormData((previous) => ({
                        ...previous,
                        name: event.target.value
                      }))
                    }
                    placeholder="e.g. Rose Embroidered Cotton Kurta"
                  />
                </div>

                <div>
                  <label
                    className="input-label"
                    htmlFor="product-style"
                  >
                    Style *
                  </label>

                  <select
                    id="product-style"
                    className="input-field"
                    required
                    value={formData.style}
                    onChange={(event) =>
                      setFormData((previous) => ({
                        ...previous,
                        style: event.target.value
                      }))
                    }
                  >
                    {styles.map((style) => (
                      <option key={style} value={style}>
                        {style}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    className="input-label"
                    htmlFor="product-fabric"
                  >
                    Fabric *
                  </label>

                  <select
                    id="product-fabric"
                    className="input-field"
                    required
                    value={formData.fabric}
                    onChange={(event) =>
                      setFormData((previous) => ({
                        ...previous,
                        fabric: event.target.value
                      }))
                    }
                  >
                    {fabrics.map((fabric) => (
                      <option key={fabric} value={fabric}>
                        {fabric}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    className="input-label"
                    htmlFor="product-price"
                  >
                    Fixed Selling Price (₹) *
                  </label>

                  <input
                    id="product-price"
                    className="input-field"
                    type="number"
                    min="0"
                    step="0.01"
                    required
                    value={formData.price}
                    onChange={(event) =>
                      setFormData((previous) => ({
                        ...previous,
                        price: event.target.value
                      }))
                    }
                    placeholder="1299"
                  />
                </div>

                <div>
                  <label
                    className="input-label"
                    htmlFor="product-status"
                  >
                    Status
                  </label>

                  <select
                    id="product-status"
                    className="input-field"
                    value={formData.status}
                    onChange={(event) =>
                      setFormData((previous) => ({
                        ...previous,
                        status: event.target.value
                      }))
                    }
                  >
                    <option value="active">
                      Active — visible to customers
                    </option>
                    <option value="draft">
                      Draft — hidden from Shop
                    </option>
                    <option value="archived">
                      Archived — hidden from Shop
                    </option>
                  </select>
                </div>

                <div className="flex items-center gap-2 md:col-span-2">
                  <input
                    id="product-featured"
                    type="checkbox"
                    checked={formData.is_featured}
                    onChange={(event) =>
                      setFormData((previous) => ({
                        ...previous,
                        is_featured: event.target.checked
                      }))
                    }
                  />

                  <label
                    htmlFor="product-featured"
                    className="text-sm text-pink-700"
                  >
                    Feature this product in the collection
                  </label>
                </div>

                <div className="md:col-span-2">
                  <label
                    className="input-label"
                    htmlFor="product-description"
                  >
                    Description
                  </label>

                  <textarea
                    id="product-description"
                    className="input-field min-h-24 resize-y"
                    value={formData.description}
                    onChange={(event) =>
                      setFormData((previous) => ({
                        ...previous,
                        description: event.target.value
                      }))
                    }
                    placeholder="Describe the material, fit, and care instructions..."
                  />
                </div>
              </div>

              {/* Product images */}

              <div>
                <label
                  className="input-label"
                  htmlFor="product-images"
                >
                  Product Images *
                </label>

                <p className="mb-2 text-xs text-pink-500">
                  JPEG, PNG, or WebP. Maximum 5 MB per image.
                </p>

                <input
                  id="product-images"
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  multiple
                  onChange={(event) => {
                    const picked = Array.from(
                      event.target.files || []
                    )

                    setNewFiles((previous) => [
                      ...previous,
                      ...picked
                    ])

                    event.target.value = ''
                  }}
                  className="input-field"
                />

                {formData.images.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-3">
                    {formData.images.map((url) => (
                      <div
                        key={url}
                        className="relative"
                      >
                        {isHttpImage(url) ? (
                          <img
                            src={url}
                            alt="Saved product"
                            className="h-24 w-20 rounded-lg border object-cover"
                          />
                        ) : (
                          <div className="flex h-24 w-20 items-center justify-center rounded-lg border bg-pink-50">
                            <ImageIcon className="h-5 w-5 text-pink-300" />
                          </div>
                        )}

                        <button
                          type="button"
                          onClick={() =>
                            removeExistingImage(url)
                          }
                          className="absolute -right-2 -top-2 rounded-full bg-rose-600 p-1 text-white"
                          aria-label="Remove image"
                        >
                          <X className="h-3 w-3" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}

                {newFiles.length > 0 && (
                  <div className="mt-3 space-y-2 text-sm text-pink-600">
                    <p>New images selected:</p>

                    {newFiles.map((file, index) => (
                      <div
                        key={`${file.name}-${file.lastModified}-${index}`}
                        className="flex items-center justify-between gap-3"
                      >
                        <span className="truncate">
                          {file.name}
                        </span>

                        <button
                          type="button"
                          className="text-rose-600 underline"
                          onClick={() =>
                            setNewFiles((previous) =>
                              previous.filter(
                                (_, fileIndex) =>
                                  fileIndex !== index
                              )
                            )
                          }
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Available sizes */}

              <div>
                <p className="input-label">
                  Available Sizes *
                </p>

                <div className="flex flex-wrap gap-3">
                  {sizes.map((size) => (
                    <label
                      key={size}
                      className="flex cursor-pointer items-center gap-2 text-sm text-pink-700"
                    >
                      <input
                        type="checkbox"
                        checked={formData.sizes.includes(size)}
                        onChange={(event) =>
                          toggleArrayValue(
                            'sizes',
                            size,
                            event.target.checked
                          )
                        }
                      />
                      {size}
                    </label>
                  ))}
                </div>
              </div>

              {/* Available colors */}

              <div>
                <p className="input-label">
                  Available Colors
                </p>

                <div className="flex flex-wrap gap-3">
                  {colors.map((color) => (
                    <label
                      key={color}
                      className="flex cursor-pointer items-center gap-2 text-sm text-pink-700"
                    >
                      <input
                        type="checkbox"
                        checked={formData.colors.includes(color)}
                        onChange={(event) =>
                          toggleArrayValue(
                            'colors',
                            color,
                            event.target.checked
                          )
                        }
                      />
                      {color}
                    </label>
                  ))}
                </div>
              </div>

              {/* Form buttons */}

              <div className="flex flex-col-reverse gap-3 border-t border-pink-100 pt-4 sm:flex-row">
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => setShowModal(false)}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>

                <button
                  type="submit"
                  disabled={saving}
                  className="btn-primary flex-1 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {saving
                    ? 'Saving product...'
                    : editingProduct
                      ? 'Save Changes'
                      : 'Create Product'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  )
}