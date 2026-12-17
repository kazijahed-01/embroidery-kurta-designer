import { useCallback, useEffect, useRef, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Plus,
  Search,
  Edit,
  Trash2,
  Image,
  RefreshCw,
  Upload,
  X
} from 'lucide-react'
import toast from 'react-hot-toast'

import { supabase } from '../lib/supabase'

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api'

const STORAGE_BUCKET = 'design-previews'
const STORAGE_FOLDER = 'embroidery'
const MAX_IMAGE_SIZE = 5 * 1024 * 1024

const categories = [
  'Nature',
  'Traditional',
  'Modern',
  'Heritage',
  'Contemporary',
  'Premium',
  'Spiritual'
]

const allPositions = [
  'neck',
  'chest',
  'sleeves',
  'front',
  'back',
  'bottom'
]

const positionLabels = {
  neck: 'Neck',
  chest: 'Chest',
  sleeves: 'Sleeves',
  front: 'Front',
  back: 'Back',
  bottom: 'Bottom'
}

const statuses = [
  'active',
  'draft',
  'archived'
]

const availableTags = [
  'floral',
  'traditional',
  'modern',
  'bridal',
  'minimal',
  'nature',
  'geometric',
  'premium'
]

const emptyForm = {
  name: '',
  category: '',
  price: '',
  positions: [],
  description: '',
  tags: [],
  status: 'active',
  image_url: '',
  preview_url: ''
}

export function AdminEmbroidery() {
  const [designs, setDesigns] = useState([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deletingId, setDeletingId] = useState(null)

  const [searchQuery, setSearchQuery] = useState('')
  const [categoryFilter, setCategoryFilter] = useState('all')
  const [statusFilter, setStatusFilter] = useState('all')

  const [showModal, setShowModal] = useState(false)
  const [editingDesign, setEditingDesign] = useState(null)

  const [formData, setFormData] = useState(emptyForm)

  // Selected local image before upload
  const [selectedImage, setSelectedImage] = useState(null)
  const [localPreview, setLocalPreview] = useState('')

  const fileInputRef = useRef(null)

  // ==========================================================
  // ACCESS TOKEN
  // ==========================================================

  const getAccessToken = async () => {
    const {
      data: { session },
      error
    } = await supabase.auth.getSession()

    if (error) {
      throw new Error(
        'Could not verify your login session.'
      )
    }

    if (!session?.access_token) {
      throw new Error(
        'Your session has expired. Please login again.'
      )
    }

    return session.access_token
  }

  // ==========================================================
  // LOAD DESIGNS
  // ==========================================================

  const loadDesigns = useCallback(async () => {
    try {
      setLoading(true)

      const {
        data: { session }
      } = await supabase.auth.getSession()

      if (!session?.access_token) {
        throw new Error(
          'Please login as admin.'
        )
      }

      const response = await fetch(
        `${API_URL}/embroidery?limit=100`,
        {
          headers: {
            Authorization:
              `Bearer ${session.access_token}`
          }
        }
      )

      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          result?.error ||
          result?.message ||
          'Failed to load embroidery designs.'
        )
      }

      setDesigns(
        Array.isArray(result?.designs)
          ? result.designs
          : []
      )
    } catch (error) {
      console.error(
        'Error loading embroidery designs:',
        error
      )

      setDesigns([])

      toast.error(
        error?.message ||
        'Failed to load embroidery designs.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadDesigns()
  }, [loadDesigns])

  // ==========================================================
  // CLEAN LOCAL PREVIEW URL
  // ==========================================================

  useEffect(() => {
    return () => {
      if (localPreview) {
        URL.revokeObjectURL(localPreview)
      }
    }
  }, [localPreview])

  // ==========================================================
  // FILTERS
  // ==========================================================

  const filteredDesigns =
    designs.filter(design => {
      const search =
        searchQuery.trim().toLowerCase()

      const name =
        design?.name?.toLowerCase() || ''

      const category =
        design?.category?.toLowerCase() || ''

      const matchesSearch =
        !search ||
        name.includes(search) ||
        category.includes(search)

      const matchesCategory =
        categoryFilter === 'all' ||
        design.category === categoryFilter

      const matchesStatus =
        statusFilter === 'all' ||
        design.status === statusFilter

      return (
        matchesSearch &&
        matchesCategory &&
        matchesStatus
      )
    })

  // ==========================================================
  // RESET IMAGE
  // ==========================================================

  const clearSelectedImage = () => {
    if (localPreview) {
      URL.revokeObjectURL(localPreview)
    }

    setSelectedImage(null)
    setLocalPreview('')

    if (fileInputRef.current) {
      fileInputRef.current.value = ''
    }
  }

  // ==========================================================
  // ADD MODAL
  // ==========================================================

  const handleAddDesign = () => {
    clearSelectedImage()

    setEditingDesign(null)

    setFormData({
      ...emptyForm,
      positions: [],
      tags: []
    })

    setShowModal(true)
  }

  // ==========================================================
  // EDIT MODAL
  // ==========================================================

  const handleEdit = design => {
    clearSelectedImage()

    setEditingDesign(design)

    setFormData({
      name: design.name || '',
      category: design.category || '',
      price: design.price ?? '',

      positions:
        Array.isArray(design.positions)
          ? [...design.positions]
          : [],

      description:
        design.description || '',

      tags:
        Array.isArray(design.tags)
          ? [...design.tags]
          : [],

      status:
        design.status || 'active',

      image_url:
        design.image_url || '',

      preview_url:
        design.preview_url || ''
    })

    setShowModal(true)
  }

  // ==========================================================
  // CLOSE MODAL
  // ==========================================================

  const closeModal = () => {
    if (saving) return

    clearSelectedImage()

    setShowModal(false)
    setEditingDesign(null)

    setFormData({
      ...emptyForm,
      positions: [],
      tags: []
    })
  }

  // ==========================================================
  // SELECT IMAGE
  // ==========================================================

  const handleImageSelect = event => {
    const file = event.target.files?.[0]

    if (!file) return

    const allowedTypes = [
      'image/png',
      'image/jpeg',
      'image/webp'
    ]

    if (!allowedTypes.includes(file.type)) {
      toast.error(
        'Please select a PNG, JPG, JPEG or WebP image.'
      )

      event.target.value = ''
      return
    }

    if (file.size > MAX_IMAGE_SIZE) {
      toast.error(
        'Image must be smaller than 5 MB.'
      )

      event.target.value = ''
      return
    }

    if (localPreview) {
      URL.revokeObjectURL(localPreview)
    }

    setSelectedImage(file)
    setLocalPreview(
      URL.createObjectURL(file)
    )
  }

  // ==========================================================
  // UPLOAD IMAGE TO SUPABASE STORAGE
  // ==========================================================

  const uploadEmbroideryImage = async file => {
    if (!file) return null

    const extension =
      file.name
        .split('.')
        .pop()
        ?.toLowerCase() || 'png'

    const safeExtension =
      extension === 'jpeg'
        ? 'jpg'
        : extension

    const randomPart =
      Math.random()
        .toString(36)
        .substring(2, 10)

    const fileName =
      `${Date.now()}-${randomPart}.${safeExtension}`

    const filePath =
      `${STORAGE_FOLDER}/${fileName}`

    const {
      error: uploadError
    } = await supabase.storage
      .from(STORAGE_BUCKET)
      .upload(
        filePath,
        file,
        {
          cacheControl: '3600',
          upsert: false,
          contentType: file.type
        }
      )

    if (uploadError) {
      console.error(
        'Storage upload error:',
        uploadError
      )

      throw new Error(
        uploadError.message ||
        'Could not upload embroidery image.'
      )
    }

    const {
      data: publicUrlData
    } = supabase.storage
      .from(STORAGE_BUCKET)
      .getPublicUrl(filePath)

    const publicUrl =
      publicUrlData?.publicUrl

    if (!publicUrl) {
      throw new Error(
        'Image uploaded but public URL could not be created.'
      )
    }

    return publicUrl
  }

  // ==========================================================
  // SAVE DESIGN
  // ==========================================================

  const handleSave = async () => {
    if (!formData.name.trim()) {
      toast.error(
        'Please enter a design name.'
      )
      return
    }

    if (!formData.category) {
      toast.error(
        'Please select a category.'
      )
      return
    }

    if (
      formData.price === '' ||
      Number(formData.price) < 0
    ) {
      toast.error(
        'Please enter a valid price.'
      )
      return
    }

    if (formData.positions.length === 0) {
      toast.error(
        'Please select at least one position.'
      )
      return
    }

    try {
      setSaving(true)

      const token =
        await getAccessToken()

      let imageUrl =
        formData.image_url.trim()

      // Upload a newly selected image.
      if (selectedImage) {
        toast.loading(
          'Uploading embroidery image...',
          {
            id: 'embroidery-upload'
          }
        )

        imageUrl =
          await uploadEmbroideryImage(
            selectedImage
          )

        toast.success(
          'Image uploaded!',
          {
            id: 'embroidery-upload'
          }
        )
      }

      const payload = {
        name:
          formData.name.trim(),

        category:
          formData.category,

        price:
          Number(formData.price),

        positions:
          formData.positions,

        description:
          formData.description.trim(),

        tags:
          formData.tags,

        status:
          formData.status,

        image_url:
          imageUrl,

        preview_url:
          formData.preview_url.trim()
      }

      const isEditing =
        Boolean(editingDesign?.id)

      const url =
        isEditing
          ? `${API_URL}/embroidery/${editingDesign.id}`
          : `${API_URL}/embroidery`

      const response =
        await fetch(url, {
          method:
            isEditing
              ? 'PUT'
              : 'POST',

          headers: {
            'Content-Type':
              'application/json',

            Authorization:
              `Bearer ${token}`
          },

          body:
            JSON.stringify(payload)
        })

      const result =
        await response.json()

      if (!response.ok) {
        const validationMessage =
          result?.errors?.[0]?.msg

        throw new Error(
          validationMessage ||
          result?.error ||
          result?.message ||
          'Could not save embroidery design.'
        )
      }

      const savedDesign =
        result?.design

      if (!savedDesign?.id) {
        throw new Error(
          'The server did not return the saved design.'
        )
      }

      if (isEditing) {
        setDesigns(prev =>
          prev.map(design =>
            design.id === savedDesign.id
              ? savedDesign
              : design
          )
        )
      } else {
        setDesigns(prev => [
          savedDesign,
          ...prev
        ])
      }

      toast.success(
        isEditing
          ? 'Design updated! ✨'
          : 'Design added! ✨'
      )

      clearSelectedImage()

      setShowModal(false)
      setEditingDesign(null)

      setFormData({
        ...emptyForm,
        positions: [],
        tags: []
      })
    } catch (error) {
      console.error(
        'Error saving embroidery design:',
        error
      )

      toast.dismiss(
        'embroidery-upload'
      )

      toast.error(
        error?.message ||
        'Failed to save embroidery design.'
      )
    } finally {
      setSaving(false)
    }
  }

  // ==========================================================
  // DELETE DESIGN
  // ==========================================================

  const handleDelete = async design => {
    const confirmed =
      window.confirm(
        `Delete "${design.name}"?\n\nThis action cannot be undone.`
      )

    if (!confirmed) return

    try {
      setDeletingId(design.id)

      const token =
        await getAccessToken()

      const response =
        await fetch(
          `${API_URL}/embroidery/${design.id}`,
          {
            method: 'DELETE',

            headers: {
              Authorization:
                `Bearer ${token}`
            }
          }
        )

      const result =
        await response.json()

      if (!response.ok) {
        throw new Error(
          result?.error ||
          result?.message ||
          'Could not delete embroidery design.'
        )
      }

      setDesigns(prev =>
        prev.filter(
          item =>
            item.id !== design.id
        )
      )

      toast.success(
        'Design deleted 🗑️'
      )
    } catch (error) {
      console.error(
        'Error deleting embroidery design:',
        error
      )

      toast.error(
        error?.message ||
        'Failed to delete embroidery design.'
      )
    } finally {
      setDeletingId(null)
    }
  }

  // ==========================================================
  // POSITION
  // ==========================================================

  const togglePosition = (
    position,
    checked
  ) => {
    setFormData(prev => ({
      ...prev,

      positions:
        checked
          ? [
              ...new Set([
                ...prev.positions,
                position
              ])
            ]
          : prev.positions.filter(
              item =>
                item !== position
            )
    }))
  }

  // ==========================================================
  // TAG
  // ==========================================================

  const toggleTag = (
    tag,
    checked
  ) => {
    setFormData(prev => ({
      ...prev,

      tags:
        checked
          ? [
              ...new Set([
                ...prev.tags,
                tag
              ])
            ]
          : prev.tags.filter(
              item =>
                item !== tag
            )
    }))
  }

  // ==========================================================
  // STATUS
  // ==========================================================

  const getStatusConfig = status => {
    switch (status) {
      case 'active':
        return {
          label: 'Active',
          color:
            'bg-green-100 text-green-700'
        }

      case 'draft':
        return {
          label: 'Draft',
          color:
            'bg-yellow-100 text-yellow-700'
        }

      case 'archived':
        return {
          label: 'Archived',
          color:
            'bg-gray-100 text-gray-700'
        }

      default:
        return {
          label:
            status || 'Unknown',

          color:
            'bg-gray-100 text-gray-700'
        }
    }
  }

  // ==========================================================
  // UI
  // ==========================================================

  return (
    <div className="space-y-6">

      {/* HEADER */}

      <motion.div
        initial={{
          opacity: 0,
          y: 20
        }}
        animate={{
          opacity: 1,
          y: 0
        }}
        transition={{
          duration: 0.5
        }}
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <h1 className="font-playfair text-3xl md:text-4xl font-bold bg-gradient-pink-dark bg-clip-text text-transparent">
            Embroidery Designs 🧵
          </h1>

          <p className="font-poppins text-pink-500 mt-1">
            Manage embroidery patterns,
            images and pricing ✨
          </p>
        </div>

        <div className="flex gap-2">
          <button
            type="button"
            onClick={loadDesigns}
            disabled={loading}
            className="btn-secondary"
          >
            <RefreshCw
              className={`w-4 h-4 mr-2 ${
                loading
                  ? 'animate-spin'
                  : ''
              }`}
            />

            Refresh
          </button>

          <button
            type="button"
            onClick={handleAddDesign}
            className="btn-primary"
          >
            <Plus className="w-4 h-4 mr-2" />
            Add Design
          </button>
        </div>
      </motion.div>

      {/* FILTERS */}

      <motion.div
        initial={{
          opacity: 0,
          y: 20
        }}
        animate={{
          opacity: 1,
          y: 0
        }}
        transition={{
          delay: 0.1,
          duration: 0.5
        }}
        className="card-elevated p-4"
      >
        <div className="flex flex-col md:flex-row gap-4">

          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-pink-400" />

            <input
              type="text"
              value={searchQuery}
              onChange={event =>
                setSearchQuery(
                  event.target.value
                )
              }
              placeholder="Search designs..."
              className="input-field pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-3">

            <select
              value={categoryFilter}
              onChange={event =>
                setCategoryFilter(
                  event.target.value
                )
              }
              className="input-field max-w-[180px]"
            >
              <option value="all">
                All Categories
              </option>

              {categories.map(category => (
                <option
                  key={category}
                  value={category}
                >
                  {category}
                </option>
              ))}
            </select>

            <select
              value={statusFilter}
              onChange={event =>
                setStatusFilter(
                  event.target.value
                )
              }
              className="input-field max-w-[150px]"
            >
              <option value="all">
                All Status
              </option>

              {statuses.map(status => (
                <option
                  key={status}
                  value={status}
                >
                  {status
                    .charAt(0)
                    .toUpperCase() +
                    status.slice(1)}
                </option>
              ))}
            </select>

          </div>
        </div>
      </motion.div>

      {/* LOADING */}

      {loading && (
        <div className="card-elevated p-12 text-center">
          <RefreshCw className="w-10 h-10 text-pink-400 mx-auto mb-3 animate-spin" />

          <p className="font-poppins text-pink-500">
            Loading embroidery designs...
          </p>
        </div>
      )}

      {/* DESIGN CARDS */}

      {!loading && (
        <motion.div
          initial={{
            opacity: 0,
            y: 20
          }}
          animate={{
            opacity: 1,
            y: 0
          }}
          className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
        >
          {filteredDesigns.map(
            (design, index) => {
              const imageUrl =
                design.preview_url ||
                design.image_url

              const statusConfig =
                getStatusConfig(
                  design.status
                )

              return (
                <motion.article
                  key={design.id}
                  initial={{
                    opacity: 0,
                    scale: 0.9
                  }}
                  animate={{
                    opacity: 1,
                    scale: 1
                  }}
                  transition={{
                    delay:
                      index * 0.03
                  }}
                  className="card-elevated overflow-hidden"
                >

                  <div className="aspect-square bg-gradient-to-br from-pink-50 to-pink-100 flex items-center justify-center relative overflow-hidden">

                    {imageUrl ? (
                      <img
                        src={imageUrl}
                        alt={design.name}
                        className="w-full h-full object-contain p-4"
                      />
                    ) : (
                      <div className="text-center text-pink-400">
                        <Image className="w-12 h-12 mx-auto mb-2" />

                        <p className="text-xs font-poppins">
                          No preview image
                        </p>
                      </div>
                    )}

                    <div className="absolute top-2 right-2">
                      <span
                        className={`px-2 py-1 rounded-full text-xs font-poppins ${statusConfig.color}`}
                      >
                        {statusConfig.label}
                      </span>
                    </div>
                  </div>

                  <div className="p-4">

                    <h3 className="font-playfair font-bold text-pink-800 mb-1">
                      {design.name}
                    </h3>

                    <p className="font-poppins text-sm text-pink-500 mb-2">
                      {design.category}
                    </p>

                    <div className="flex flex-wrap gap-1 mb-3">
                      {(design.positions || []).map(
                        position => (
                          <span
                            key={position}
                            className="badge badge-pink text-xs"
                          >
                            {positionLabels[
                              position
                            ] || position}
                          </span>
                        )
                      )}
                    </div>

                    <div className="flex items-center justify-between">

                      <div>
                        <p className="font-playfair font-bold text-pink-700">
                          ₹
                          {Number(
                            design.price || 0
                          )}
                        </p>

                        <p className="font-poppins text-xs text-pink-400">
                          {Number(
                            design.usage_count ||
                            0
                          )}{' '}
                          uses
                        </p>
                      </div>

                      <div className="flex gap-1">

                        <button
                          type="button"
                          onClick={() =>
                            handleEdit(
                              design
                            )
                          }
                          className="p-2 rounded-lg text-pink-500 hover:bg-pink-100"
                        >
                          <Edit className="w-4 h-4" />
                        </button>

                        <button
                          type="button"
                          onClick={() =>
                            handleDelete(
                              design
                            )
                          }
                          disabled={
                            deletingId ===
                            design.id
                          }
                          className="p-2 rounded-lg text-rose-500 hover:bg-rose-100 disabled:opacity-40"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>

                      </div>
                    </div>
                  </div>
                </motion.article>
              )
            }
          )}
        </motion.div>
      )}

      {!loading &&
        filteredDesigns.length === 0 && (
          <div className="card-elevated p-12 text-center">
            <Search className="w-12 h-12 text-pink-300 mx-auto mb-3" />

            <p className="font-poppins text-pink-500">
              No embroidery designs found
            </p>
          </div>
        )}

      {/* MODAL */}

      <AnimatePresence>
        {showModal && (
          <motion.div
            initial={{
              opacity: 0
            }}
            animate={{
              opacity: 1
            }}
            exit={{
              opacity: 0
            }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={closeModal}
          >
            <motion.div
              initial={{
                scale: 0.9,
                opacity: 0
              }}
              animate={{
                scale: 1,
                opacity: 1
              }}
              exit={{
                scale: 0.9,
                opacity: 0
              }}
              className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-3xl"
              onClick={event =>
                event.stopPropagation()
              }
            >

              <div className="p-6 border-b border-pink-100 flex items-center justify-between">

                <h2 className="font-playfair text-2xl font-bold text-pink-800">
                  {editingDesign
                    ? 'Edit Design'
                    : 'Add New Embroidery Design'}
                </h2>

                <button
                  type="button"
                  disabled={saving}
                  onClick={closeModal}
                  className="p-2 rounded-xl text-pink-500 hover:bg-pink-100"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              <form
                onSubmit={event => {
                  event.preventDefault()
                  handleSave()
                }}
                className="p-6 space-y-6"
              >

                {/* BASIC DETAILS */}

                <div className="grid md:grid-cols-2 gap-4">

                  <div>
                    <label className="input-label">
                      Design Name *
                    </label>

                    <input
                      type="text"
                      value={formData.name}
                      onChange={event =>
                        setFormData(
                          prev => ({
                            ...prev,
                            name:
                              event.target.value
                          })
                        )
                      }
                      className="input-field"
                      placeholder="e.g. Floral Garden"
                      required
                    />
                  </div>

                  <div>
                    <label className="input-label">
                      Category *
                    </label>

                    <select
                      value={
                        formData.category
                      }
                      onChange={event =>
                        setFormData(
                          prev => ({
                            ...prev,
                            category:
                              event.target.value
                          })
                        )
                      }
                      className="input-field"
                      required
                    >
                      <option value="">
                        Select category
                      </option>

                      {categories.map(
                        category => (
                          <option
                            key={category}
                            value={category}
                          >
                            {category}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div>
                    <label className="input-label">
                      Price (₹) *
                    </label>

                    <input
                      type="number"
                      value={formData.price}
                      onChange={event =>
                        setFormData(
                          prev => ({
                            ...prev,
                            price:
                              event.target.value
                          })
                        )
                      }
                      className="input-field"
                      min="0"
                      step="0.01"
                      required
                    />
                  </div>

                  <div>
                    <label className="input-label">
                      Status
                    </label>

                    <select
                      value={formData.status}
                      onChange={event =>
                        setFormData(
                          prev => ({
                            ...prev,
                            status:
                              event.target.value
                          })
                        )
                      }
                      className="input-field"
                    >
                      {statuses.map(
                        status => (
                          <option
                            key={status}
                            value={status}
                          >
                            {status
                              .charAt(0)
                              .toUpperCase() +
                              status.slice(1)}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                </div>

                {/* IMAGE UPLOAD */}

                <div>
                  <label className="input-label">
                    Embroidery Image
                  </label>

                  <input
                    ref={fileInputRef}
                    type="file"
                    accept="image/png,image/jpeg,image/webp"
                    onChange={handleImageSelect}
                    className="hidden"
                  />

                  <button
                    type="button"
                    disabled={saving}
                    onClick={() =>
                      fileInputRef.current?.click()
                    }
                    className="w-full mt-2 border-2 border-dashed border-pink-200 hover:border-pink-400 bg-pink-50/50 hover:bg-pink-50 rounded-2xl p-6 transition-all"
                  >
                    <Upload className="w-8 h-8 text-pink-500 mx-auto mb-2" />

                    <p className="font-poppins font-medium text-pink-700">
                      {selectedImage
                        ? 'Choose another image'
                        : editingDesign?.image_url
                          ? 'Replace embroidery image'
                          : 'Choose embroidery image'}
                    </p>

                    <p className="font-poppins text-xs text-pink-400 mt-1">
                      PNG, JPG, JPEG or WebP • Maximum 5 MB
                    </p>
                  </button>

                  {selectedImage && (
                    <div className="mt-3 flex items-center justify-between bg-pink-50 rounded-xl p-3">

                      <div className="min-w-0">
                        <p className="font-poppins text-sm text-pink-700 truncate">
                          {selectedImage.name}
                        </p>

                        <p className="font-poppins text-xs text-pink-400">
                          {(
                            selectedImage.size /
                            1024 /
                            1024
                          ).toFixed(2)}{' '}
                          MB
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={clearSelectedImage}
                        className="p-2 text-rose-500 hover:bg-rose-100 rounded-lg"
                      >
                        <X className="w-4 h-4" />
                      </button>

                    </div>
                  )}

                  {(localPreview ||
                    formData.preview_url ||
                    formData.image_url) && (
                    <div className="mt-4">

                      <p className="input-label mb-2">
                        Image Preview
                      </p>

                      <div className="w-48 h-48 rounded-2xl border border-pink-100 bg-pink-50 overflow-hidden flex items-center justify-center">

                        <img
                          src={
                            localPreview ||
                            formData.preview_url ||
                            formData.image_url
                          }
                          alt="Embroidery preview"
                          className="w-full h-full object-contain p-3"
                        />

                      </div>

                    </div>
                  )}
                </div>

                {/* POSITIONS */}

                <div>
                  <label className="input-label">
                    Available Positions *
                  </label>

                  <div className="flex flex-wrap gap-3 mt-2">

                    {allPositions.map(
                      position => (
                        <label
                          key={position}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={formData.positions.includes(
                              position
                            )}
                            onChange={event =>
                              togglePosition(
                                position,
                                event.target.checked
                              )
                            }
                            className="w-4 h-4 text-pink-500 rounded border-pink-300"
                          />

                          <span className="font-poppins text-sm text-pink-700">
                            {
                              positionLabels[
                                position
                              ]
                            }
                          </span>
                        </label>
                      )
                    )}

                  </div>
                </div>

                {/* DESCRIPTION */}

                <div>
                  <label className="input-label">
                    Description
                  </label>

                  <textarea
                    value={
                      formData.description
                    }
                    onChange={event =>
                      setFormData(
                        prev => ({
                          ...prev,
                          description:
                            event.target.value
                        })
                      )
                    }
                    className="input-field min-h-[100px] resize-y"
                    placeholder="Describe this embroidery pattern..."
                  />
                </div>

                {/* TAGS */}

                <div>
                  <label className="input-label">
                    Tags
                  </label>

                  <div className="flex flex-wrap gap-3 mt-2">

                    {availableTags.map(
                      tag => (
                        <label
                          key={tag}
                          className="flex items-center gap-2 cursor-pointer"
                        >
                          <input
                            type="checkbox"
                            checked={formData.tags.includes(
                              tag
                            )}
                            onChange={event =>
                              toggleTag(
                                tag,
                                event.target.checked
                              )
                            }
                            className="w-4 h-4 text-pink-500 rounded border-pink-300"
                          />

                          <span className="font-poppins text-sm text-pink-700 capitalize">
                            {tag}
                          </span>
                        </label>
                      )
                    )}

                  </div>
                </div>

                {/* OPTIONAL MANUAL URL */}

                <div>
                  <label className="input-label">
                    Manual Image URL
                  </label>

                  <input
                    type="url"
                    value={
                      formData.image_url
                    }
                    disabled={
                      Boolean(selectedImage)
                    }
                    onChange={event =>
                      setFormData(
                        prev => ({
                          ...prev,
                          image_url:
                            event.target.value
                        })
                      )
                    }
                    className="input-field disabled:opacity-50"
                    placeholder="Optional image URL"
                  />

                  <p className="font-poppins text-xs text-pink-400 mt-2">
                    Optional. Uploading an image above will automatically replace this URL.
                  </p>
                </div>

                {/* PREVIEW URL */}

                <div>
                  <label className="input-label">
                    Preview Image URL
                  </label>

                  <input
                    type="url"
                    value={
                      formData.preview_url
                    }
                    onChange={event =>
                      setFormData(
                        prev => ({
                          ...prev,
                          preview_url:
                            event.target.value
                        })
                      )
                    }
                    className="input-field"
                    placeholder="Optional preview URL"
                  />
                </div>

                {/* ACTIONS */}

                <div className="flex gap-3 pt-4 border-t border-pink-100">

                  <button
                    type="button"
                    disabled={saving}
                    onClick={closeModal}
                    className="btn-secondary flex-1 disabled:opacity-50"
                  >
                    Cancel
                  </button>

                  <button
                    type="submit"
                    disabled={saving}
                    className="btn-primary flex-1 disabled:opacity-50"
                  >
                    {saving
                      ? selectedImage
                        ? 'Uploading & Saving...'
                        : 'Saving...'
                      : editingDesign
                        ? 'Update Design'
                        : 'Create Design'}
                  </button>

                </div>

              </form>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}