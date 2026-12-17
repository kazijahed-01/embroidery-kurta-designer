import { useCallback, useEffect, useState } from 'react'
import {
  AlertCircle,
  CircleDollarSign,
  LoaderCircle,
  RefreshCw,
  Save
} from 'lucide-react'
import toast from 'react-hot-toast'

import { supabase } from '../lib/supabase'

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api'

// Use the existing public bucket for product images.
const FABRIC_IMAGE_BUCKET = 'product-images'

const MAX_IMAGE_SIZE = 5 * 1024 * 1024 // 5 MB

// ============================================================
// PRICING SECTION
// ============================================================

function PricingSection({
  title,
  description,
  rows,
  type,
  savingKey,
  onPriceChange,
  onSave,
  selectedImages,
  onImageChange
}) {
  return (
    <section className="card-elevated overflow-hidden">
      <div className="border-b border-pink-100 px-5 py-4 dark:border-gray-700">
        <h2 className="font-playfair text-xl font-bold text-pink-800 dark:text-pink-200">
          {title}
        </h2>

        <p className="mt-1 text-sm text-gray-500 dark:text-gray-300">
          {description}
        </p>
      </div>

      <div className="space-y-3 p-4 sm:p-5">
        {rows.map((item) => {
          const itemKey = `${type}:${item.id}`
          const isSaving = savingKey === itemKey
          const selectedImage = selectedImages?.[item.id]

          return (
            <div
              key={item.id}
              className="grid grid-cols-1 gap-3 rounded-2xl border border-pink-100 bg-white/70 p-4 sm:grid-cols-[minmax(0,1fr)_9rem_auto] sm:items-center dark:border-gray-700 dark:bg-gray-800/60"
            >
              {/* Item information and fabric image upload */}
              <div className="min-w-0">
                <p className="font-poppins font-semibold text-pink-900 dark:text-pink-100">
                  {item.name}
                </p>

                <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                  ID: {item.id}
                </p>

                {type === 'fabric' && (
                  <div className="mt-3">
                    {item.image_url ? (
                      <img
                        src={item.image_url}
                        alt={`${item.name} fabric`}
                        className="mb-2 h-24 w-24 rounded-xl border border-pink-100 bg-pink-50 object-cover"
                        loading="lazy"
                      />
                    ) : (
                      <div className="mb-2 flex h-24 w-24 items-center justify-center rounded-xl border border-dashed border-pink-200 bg-pink-50 text-center text-xs text-pink-500">
                        No image uploaded
                      </div>
                    )}

                    <label className="block text-xs font-medium text-gray-600 dark:text-gray-300">
                      Upload fabric image

                      <input
                        type="file"
                        accept="image/*"
                        className="mt-2 block w-full max-w-full text-xs"
                        disabled={savingKey !== null}
                        onChange={(event) => {
                          const file = event.target.files?.[0] || null

                          onImageChange(item.id, file)

                          // Allow the same file to be selected again.
                          event.target.value = ''
                        }}
                      />
                    </label>

                    {selectedImage && (
                      <p className="mt-2 break-all text-xs text-pink-600 dark:text-pink-300">
                        Selected: {selectedImage.name}
                      </p>
                    )}

                    {selectedImage && (
                      <p className="mt-1 text-xs text-gray-500 dark:text-gray-400">
                        Click Save changes to upload the image.
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Price field */}
              <label className="block">
                <span className="mb-1 block text-xs font-medium text-gray-500 dark:text-gray-300">
                  Price (₹)
                </span>

                <input
                  type="number"
                  min="0"
                  step="0.01"
                  inputMode="decimal"
                  value={item.price}
                  disabled={savingKey !== null}
                  onChange={(event) =>
                    onPriceChange(type, item.id, event.target.value)
                  }
                  className="input-field w-full"
                  aria-label={`${item.name} price in rupees`}
                />
              </label>

              {/* Save button */}
              <button
                type="button"
                onClick={() => onSave(type, item)}
                disabled={savingKey !== null}
                className="btn-primary inline-flex min-h-11 items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
              >
                {isSaving ? (
                  <LoaderCircle className="h-4 w-4 animate-spin" />
                ) : (
                  <Save className="h-4 w-4" />
                )}

                {isSaving
                  ? 'Saving…'
                  : type === 'fabric'
                    ? 'Save changes'
                    : 'Save price'}
              </button>
            </div>
          )
        })}

        {rows.length === 0 && (
          <p className="py-6 text-center text-sm text-gray-500 dark:text-gray-300">
            No pricing records were returned by the API.
          </p>
        )}
      </div>
    </section>
  )
}

// ============================================================
// ADMIN PRICING PAGE
// ============================================================

export function AdminPricing() {
  const [styles, setStyles] = useState([])
  const [fabrics, setFabrics] = useState([])
  const [selectedFabricImages, setSelectedFabricImages] = useState({})
  const [loading, setLoading] = useState(true)
  const [savingKey, setSavingKey] = useState(null)
  const [errorMessage, setErrorMessage] = useState('')

  // ==========================================================
  // LOAD PRICES AND FABRIC IMAGE URLS
  // ==========================================================

  const loadPricing = useCallback(async () => {
    setLoading(true)
    setErrorMessage('')

    try {
      const response = await fetch(`${API_URL}/pricing`, {
        headers: {
          Accept: 'application/json'
        }
      })

      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        throw new Error(
          result?.message ||
          result?.error ||
          'Unable to load pricing. Check that the backend is running.'
        )
      }

      setStyles(
        (Array.isArray(result?.styles) ? result.styles : []).map(
          (item) => ({
            ...item,
            price: String(item.price ?? 0)
          })
        )
      )

      setFabrics(
        (Array.isArray(result?.fabrics) ? result.fabrics : []).map(
          (item) => ({
            ...item,
            price: String(item.price ?? 0),
            image_url: item.image_url || ''
          })
        )
      )
    } catch (error) {
      console.error('Unable to load admin pricing:', error)

      setErrorMessage(
        error?.message || 'Unable to load pricing. Please try again.'
      )
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    loadPricing()
  }, [loadPricing])

  // ==========================================================
  // CHANGE PRICE
  // ==========================================================

  const handlePriceChange = (type, id, value) => {
    const setter = type === 'style' ? setStyles : setFabrics

    setter((currentRows) =>
      currentRows.map((row) =>
        row.id === id
          ? { ...row, price: value }
          : row
      )
    )
  }

  // ==========================================================
  // SELECT FABRIC IMAGE
  // ==========================================================

  const handleImageChange = (id, file) => {
    if (!file) {
      setSelectedFabricImages((current) => {
        const updated = { ...current }
        delete updated[id]
        return updated
      })

      return
    }

    if (!file.type.startsWith('image/')) {
      toast.error('Please select a valid image file.')
      return
    }

    if (file.size > MAX_IMAGE_SIZE) {
      toast.error('Fabric images must be 5 MB or smaller.')
      return
    }

    setSelectedFabricImages((current) => ({
      ...current,
      [id]: file
    }))
  }

  // ==========================================================
  // SAVE PRICE AND, IF SELECTED, FABRIC IMAGE
  // ==========================================================

  const handleSavePrice = async (type, item) => {
    if (
      item.price === '' ||
      !Number.isFinite(Number(item.price)) ||
      Number(item.price) < 0
    ) {
      toast.error('Enter a valid price of ₹0 or more.')
      return
    }

    const numericPrice = Number(item.price)
    const itemKey = `${type}:${item.id}`
    const selectedImage =
      type === 'fabric'
        ? selectedFabricImages[item.id]
        : null

    setSavingKey(itemKey)

    try {
      // ------------------------------------------------------
      // 1. Confirm the admin session.
      // ------------------------------------------------------

      const {
        data: { session },
        error: sessionError
      } = await supabase.auth.getSession()

      if (sessionError) {
        throw sessionError
      }

      if (!session?.access_token) {
        throw new Error(
          'Your session has expired. Please log in again.'
        )
      }

      let uploadedImageUrl = null

      // ------------------------------------------------------
      // 2. Upload the selected fabric image to Supabase Storage.
      // ------------------------------------------------------

      if (selectedImage) {
        const uniqueId =
          globalThis.crypto?.randomUUID
            ? globalThis.crypto.randomUUID()
            : `${Date.now()}-${Math.random().toString(36).slice(2)}`

        const extension =
          selectedImage.name
            .split('.')
            .pop()
            ?.replace(/[^a-zA-Z0-9]/g, '')
            .toLowerCase() || 'png'

        const filePath =
          `fabrics/${item.id}/${uniqueId}.${extension}`

        const { error: uploadError } = await supabase.storage
          .from(FABRIC_IMAGE_BUCKET)
          .upload(filePath, selectedImage, {
            contentType: selectedImage.type,
            upsert: false
          })

        if (uploadError) {
          throw new Error(
            `Unable to upload fabric image: ${uploadError.message}`
          )
        }

        // Get the public URL for the uploaded image.
        const { data: publicUrlData } = supabase.storage
          .from(FABRIC_IMAGE_BUCKET)
          .getPublicUrl(filePath)

        uploadedImageUrl = publicUrlData?.publicUrl

        if (!uploadedImageUrl) {
          throw new Error(
            'The image was uploaded, but its public URL could not be generated.'
          )
        }
      }

      // ------------------------------------------------------
      // 3. Update the price and optional image URL through
      //    the existing authenticated backend endpoint.
      // ------------------------------------------------------

      const endpoint =
        type === 'style'
          ? `/pricing/kurta-style/${encodeURIComponent(item.id)}`
          : `/pricing/fabric/${encodeURIComponent(item.id)}`

      const requestBody = {
        price: numericPrice
      }

      if (uploadedImageUrl) {
        requestBody.image_url = uploadedImageUrl
      }

      const response = await fetch(`${API_URL}${endpoint}`, {
        method: 'PATCH',
        headers: {
          Accept: 'application/json',
          'Content-Type': 'application/json',
          Authorization: `Bearer ${session.access_token}`
        },
        body: JSON.stringify(requestBody)
      })

      const result = await response.json().catch(() => ({}))

      if (!response.ok) {
        const validationMessage = Array.isArray(result?.errors)
          ? result.errors
              .map((entry) => entry.msg)
              .filter(Boolean)
              .join(' ')
          : ''

        throw new Error(
          result?.message ||
          result?.error ||
          validationMessage ||
          'Unable to save your changes.'
        )
      }

      // ------------------------------------------------------
      // 4. Update the screen with the saved database values.
      // ------------------------------------------------------

      const savedItem =
        type === 'style'
          ? result?.style
          : result?.fabric

      const savedPrice = Number(
        savedItem?.price ?? numericPrice
      )

      const setter = type === 'style' ? setStyles : setFabrics

      setter((currentRows) =>
        currentRows.map((row) =>
          row.id === item.id
            ? {
                ...row,
                price: String(savedPrice),
                ...(type === 'fabric'
                  ? {
                      image_url:
                        savedItem?.image_url ??
                        uploadedImageUrl ??
                        row.image_url ??
                        ''
                    }
                  : {})
              }
            : row
        )
      )

      // Clear the selected file only after the save succeeds.
      if (selectedImage && uploadedImageUrl) {
        setSelectedFabricImages((current) => {
          const updated = { ...current }
          delete updated[item.id]
          return updated
        })
      }

      if (type === 'fabric' && uploadedImageUrl) {
        toast.success(
          `${item.name} price and image saved successfully.`
        )
      } else {
        toast.success(`${item.name} price saved successfully.`)
      }
    } catch (error) {
      console.error('Unable to save pricing or fabric image:', error)

      toast.error(
        error?.message || 'Unable to save your changes.'
      )
    } finally {
      setSavingKey(null)
    }
  }

  // ==========================================================
  // RENDER PAGE
  // ==========================================================

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <div className="flex items-center gap-3">
            <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-pink-100 text-pink-700 dark:bg-gray-700 dark:text-pink-200">
              <CircleDollarSign className="h-6 w-6" />
            </span>

            <div>
              <h1 className="font-playfair text-3xl font-bold text-pink-800 dark:text-pink-200">
                Design Studio Pricing
              </h1>

              <p className="mt-1 text-sm text-gray-500 dark:text-gray-300">
                Manage kurta prices, fabric prices, and fabric images.
              </p>
            </div>
          </div>
        </div>

        <button
          type="button"
          onClick={loadPricing}
          disabled={loading || savingKey !== null}
          className="btn-secondary inline-flex min-h-11 items-center justify-center gap-2 disabled:cursor-not-allowed disabled:opacity-60"
        >
          <RefreshCw
            className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`}
          />

          Refresh prices
        </button>
      </div>

      {/* Error message */}
      {errorMessage && (
        <div
          role="alert"
          className="flex flex-col gap-3 rounded-2xl border border-red-200 bg-red-50 p-4 text-red-800 sm:flex-row sm:items-center dark:border-red-900 dark:bg-red-950/40 dark:text-red-200"
        >
          <AlertCircle className="h-5 w-5 shrink-0" />

          <p className="flex-1 text-sm">{errorMessage}</p>

          <button
            type="button"
            onClick={loadPricing}
            className="rounded-xl border border-red-300 px-4 py-2 text-sm font-semibold hover:bg-red-100 dark:border-red-800 dark:hover:bg-red-900/40"
          >
            Try again
          </button>
        </div>
      )}

      {/* Pricing sections */}
      {loading ? (
        <div className="card-elevated flex min-h-48 items-center justify-center gap-3 p-8 text-pink-700 dark:text-pink-200">
          <LoaderCircle className="h-6 w-6 animate-spin" />

          <span>Loading prices…</span>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
          <PricingSection
            title="Kurta Style Base Prices"
            description="The base price for each design shape."
            rows={styles}
            type="style"
            savingKey={savingKey}
            onPriceChange={handlePriceChange}
            onSave={handleSavePrice}
            selectedImages={selectedFabricImages}
            onImageChange={handleImageChange}
          />

          <PricingSection
            title="Fabric Add-on Prices"
            description="Manage extra fabric charges and upload the images shown in Design Studio."
            rows={fabrics}
            type="fabric"
            savingKey={savingKey}
            onPriceChange={handlePriceChange}
            onSave={handleSavePrice}
            selectedImages={selectedFabricImages}
            onImageChange={handleImageChange}
          />
        </div>
      )}
    </div>
  )
}