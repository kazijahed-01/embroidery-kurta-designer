import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { useDesign } from '../context/DesignContext'
import { useCart } from '../context/CartContext'
import { useAuth } from '../context/AuthContext'
import {
  ChevronLeft,
  ChevronRight,
  Check,
  Save,
  Heart,
  RotateCcw,
  Maximize2,
  Minimize2
} from 'lucide-react'
import toast from 'react-hot-toast'

// --------------------------------------------------
// KURTA IMAGES
// Files must exist in frontend/public/kurtas/
// --------------------------------------------------

const kurtaImages = {
  straight: '/kurtas/kurta-collection1.png',
  anarkali: '/kurtas/kurta-collection2.png',
  'a-line': '/kurtas/kurta-collection3.png',
  short: '/kurtas/kurta-collection4.png',
  long: '/kurtas/kurta-collection5.png',
  western: '/kurtas/kurta-collection6.png'
}

// --------------------------------------------------
// DESIGN STEPS
// --------------------------------------------------

const steps = [
  { id: 1, label: 'Kurta Style', icon: '👗' },
  { id: 2, label: 'Fabric', icon: '☁️' },
  { id: 3, label: 'Color', icon: '🎨' },
  { id: 4, label: 'Embroidery', icon: '🧵' },
  { id: 5, label: 'Position', icon: '📍' },
  { id: 6, label: 'Customize', icon: '✨' },
  { id: 7, label: 'Preview', icon: '👁️' }
]

const embroideryColors = [
  '#ec4899',
  '#be185d',
  '#9d174d',
  '#f43f5e',
  '#ffffff',
  '#1f2937',
  '#fbbf24',
  '#059669',
  '#2563eb',
  '#9333ea',
  '#ea580c',
  '#0d9488'
]

// --------------------------------------------------
// EMBROIDERY COLOR FILTER
// --------------------------------------------------

const hexToFilter = hex => {
  const filters = {
    '#ec4899': 'hue-rotate(300deg) saturate(1.5)',
    '#be185d': 'hue-rotate(320deg) saturate(2)',
    '#9d174d': 'hue-rotate(320deg) saturate(2.5)',
    '#f43f5e': 'hue-rotate(330deg) saturate(2)',
    '#ffffff': 'grayscale(1) brightness(2)',
    '#1f2937': 'grayscale(1) brightness(0.45)',
    '#fbbf24': 'hue-rotate(15deg) saturate(2)',
    '#059669': 'hue-rotate(100deg) saturate(2)',
    '#2563eb': 'hue-rotate(200deg) saturate(2)',
    '#9333ea': 'hue-rotate(260deg) saturate(2)',
    '#ea580c': 'hue-rotate(340deg) saturate(2)',
    '#0d9488': 'hue-rotate(120deg) saturate(2)'
  }

  return filters[hex?.toLowerCase()] || 'none'
}

// --------------------------------------------------
// SAFE COLOR HELPERS
// --------------------------------------------------

const normalizeHex = color =>
  /^#[0-9a-f]{6}$/i.test(color || '')
    ? color
    : '#ffffff'

const getRgb = hex => ({
  r: parseInt(hex.slice(1, 3), 16),
  g: parseInt(hex.slice(3, 5), 16),
  b: parseInt(hex.slice(5, 7), 16)
})

const clamp = (value, min, max) =>
  Math.max(min, Math.min(max, value))

// --------------------------------------------------
// RECOLOUR KURTA IMAGE
// --------------------------------------------------

function useRecoloredKurta(imagePath, color) {
  const [recoloredImage, setRecoloredImage] = useState('')
  const [imageError, setImageError] = useState(false)

  useEffect(() => {
    let cancelled = false
    let generatedUrl = ''

    setRecoloredImage('')
    setImageError(false)

    if (!imagePath) {
      setImageError(true)
      return undefined
    }

    const image = new Image()

    image.onload = () => {
      if (cancelled) return

      try {
        const canvas = document.createElement('canvas')

        canvas.width = image.naturalWidth
        canvas.height = image.naturalHeight

        const ctx = canvas.getContext('2d', {
          willReadFrequently: true
        })

        if (!ctx) {
          throw new Error('Canvas is unavailable')
        }

        ctx.drawImage(image, 0, 0)

        const imageData = ctx.getImageData(
          0,
          0,
          canvas.width,
          canvas.height
        )

        const pixels = imageData.data
        const rgb = getRgb(normalizeHex(color))

        for (let i = 0; i < pixels.length; i += 4) {
          const alpha = pixels[i + 3]

          // Preserve transparent background pixels.
          if (alpha === 0) continue

          const brightness =
            (
              pixels[i] * 0.299 +
              pixels[i + 1] * 0.587 +
              pixels[i + 2] * 0.114
            ) / 255

          const shade = 0.35 + brightness * 0.65

          pixels[i] = Math.round(rgb.r * shade)
          pixels[i + 1] = Math.round(rgb.g * shade)
          pixels[i + 2] = Math.round(rgb.b * shade)
        }

        ctx.putImageData(imageData, 0, 0)

        canvas.toBlob(blob => {
          if (!blob) {
            if (!cancelled) setImageError(true)
            return
          }

          const url = URL.createObjectURL(blob)

          // Avoid leaking a URL if the effect was cancelled
          // while canvas.toBlob() was processing.
          if (cancelled) {
            URL.revokeObjectURL(url)
            return
          }

          generatedUrl = url
          setRecoloredImage(url)
        }, 'image/png')
      } catch (error) {
        console.error('Kurta recolouring failed:', error)

        if (!cancelled) setImageError(true)
      }
    }

    image.onerror = () => {
      if (!cancelled) setImageError(true)
    }

    image.src = imagePath

    return () => {
      cancelled = true

      if (generatedUrl) {
        URL.revokeObjectURL(generatedUrl)
      }
    }
  }, [imagePath, color])

  return { recoloredImage, imageError }
}

// --------------------------------------------------
// EMBROIDERY MARK
// --------------------------------------------------

function EmbroideryMark({
  imageUrl,
  color,
  large = false
}) {
  if (!imageUrl) {
    return (
      <span
        className={
          large
            ? 'text-6xl inline-block leading-none'
            : 'text-4xl inline-block leading-none'
        }
        role="img"
        aria-label="Embroidery design"
      >
        🧵
      </span>
    )
  }

  return (
    <img
      src={imageUrl}
      alt="Embroidery design"
      className={
        large
          ? 'w-20 h-20 object-contain'
          : 'w-14 h-14 object-contain'
      }
      style={{
        filter: hexToFilter(color),
        WebkitFilter: hexToFilter(color)
      }}
    />
  )
}

// --------------------------------------------------
// LOAD AN IMAGE
// --------------------------------------------------

function loadCanvasImage(src, useCrossOrigin = false) {
  return new Promise((resolve, reject) => {
    const image = new Image()

    if (useCrossOrigin) {
      image.crossOrigin = 'anonymous'
    }

    image.onload = () => resolve(image)

    image.onerror = () => {
      reject(new Error(`Could not load image: ${src}`))
    }

    image.src = src
  })
}

// --------------------------------------------------
// CREATE CUSTOMIZED KURTA IMAGE
// --------------------------------------------------

async function createCustomizedKurtaImage({
  imagePath,
  color,
  embroideryImageUrl,
  embroideryColor,
  position,
  customizations,
  styleName
}) {
  if (!imagePath) {
    throw new Error('No kurta image was selected.')
  }

  const image = await loadCanvasImage(imagePath)

  const canvas = document.createElement('canvas')
  canvas.width = 600
  canvas.height = 800

  const ctx = canvas.getContext('2d', {
    willReadFrequently: true
  })

  if (!ctx) {
    throw new Error('Could not create the preview canvas.')
  }

  ctx.clearRect(0, 0, canvas.width, canvas.height)

  // Draw the kurta using the same aspect-ratio logic
  // as the on-screen preview.
  const kurtaScale = Math.min(
    canvas.width / image.naturalWidth,
    canvas.height / image.naturalHeight
  )

  const width = image.naturalWidth * kurtaScale
  const height = image.naturalHeight * kurtaScale

  const left = (canvas.width - width) / 2
  const top = (canvas.height - height) / 2

  ctx.drawImage(image, left, top, width, height)

  // Recolour the visible pixels while preserving alpha.
  // Note: opaque backgrounds and other opaque details in
  // the source image will also be recoloured. Transparent
  // PNG assets are recommended.
  const imageData = ctx.getImageData(
    0,
    0,
    canvas.width,
    canvas.height
  )

  const pixels = imageData.data
  const rgb = getRgb(normalizeHex(color))

  for (let i = 0; i < pixels.length; i += 4) {
    if (pixels[i + 3] === 0) continue

    const brightness =
      (
        pixels[i] * 0.299 +
        pixels[i + 1] * 0.587 +
        pixels[i + 2] * 0.114
      ) / 255

    const shade = 0.35 + brightness * 0.65

    pixels[i] = clamp(Math.round(rgb.r * shade), 0, 255)
    pixels[i + 1] = clamp(Math.round(rgb.g * shade), 0, 255)
    pixels[i + 2] = clamp(Math.round(rgb.b * shade), 0, 255)
  }

  ctx.putImageData(imageData, 0, 0)

  // Add the embroidery.
  if (position?.coords) {
    const offsetX = Number(customizations?.x ?? 0)
    const offsetY = Number(customizations?.y ?? 0)
    const scale = clamp(
      Number(customizations?.scale ?? 1),
      0.25,
      3
    )
    const rotation = Number(customizations?.rotation ?? 0)

    const px = canvas.width * (
      Number(position.coords.x) + offsetX
    ) / 100

    const py = canvas.height * (
      Number(position.coords.y) + offsetY
    ) / 100

    ctx.save()
    ctx.translate(px, py)
    ctx.rotate((rotation * Math.PI) / 180)

    if (embroideryImageUrl) {
      try {
        const embroideryImage = await loadCanvasImage(
          embroideryImageUrl,
          true
        )

        const size = 90 * scale

        ctx.filter = hexToFilter(embroideryColor)

        ctx.drawImage(
          embroideryImage,
          -size / 2,
          -size / 2,
          size,
          size
        )

        ctx.filter = 'none'
      } catch (error) {
        console.warn(
          'Could not draw embroidery image:',
          error
        )

        ctx.filter = 'none'
        ctx.fillStyle = embroideryColor || '#ec4899'
        ctx.font = `${48 * scale}px sans-serif`
        ctx.textAlign = 'center'
        ctx.textBaseline = 'middle'
        ctx.fillText('🧵', 0, 0)
      }
    } else {
      ctx.fillStyle = embroideryColor || '#ec4899'
      ctx.font = `${48 * scale}px sans-serif`
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText('🧵', 0, 0)
    }

    ctx.restore()
  }

  // Preview title.
  ctx.fillStyle = 'rgba(255,255,255,0.9)'
  ctx.fillRect(20, 750, 560, 35)

  ctx.fillStyle = '#831843'
  ctx.font = 'bold 20px sans-serif'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'

  ctx.fillText(styleName || 'Your Kurta', 300, 767)

  return new Promise((resolve, reject) => {
    try {
      canvas.toBlob(
        blob => {
          if (!blob) {
            reject(
              new Error('Could not generate the kurta preview.')
            )
            return
          }

          resolve(blob)
        },
        'image/png'
      )
    } catch (error) {
      reject(error)
    }
  })
}

// --------------------------------------------------
// DRAGGABLE AND RESIZABLE EMBROIDERY
// --------------------------------------------------

function DraggableEmbroidery({
  imageUrl,
  color,
  left,
  top,
  scale = 1,
  rotation = 0,
  editable = false,
  onMove,
  onScaleChange,
  large = false
}) {
  const dragRef = useRef(null)
  const resizeRef = useRef(null)
  const [dragging, setDragging] = useState(false)
  const [resizing, setResizing] = useState(false)

  const getPoint = event => {
    const container = event.currentTarget.closest(
      '[data-kurta-preview]'
    )

    if (!container) return null

    const rect = container.getBoundingClientRect()

    if (!rect.width || !rect.height) return null

    return {
      x: ((event.clientX - rect.left) / rect.width) * 100,
      y: ((event.clientY - rect.top) / rect.height) * 100
    }
  }

  const startDrag = event => {
    if (!editable || resizing) return

    if (event.target.closest('[data-resize-handle]')) {
      return
    }

    event.preventDefault()
    event.stopPropagation()

    const point = getPoint(event)

    if (!point) return

    dragRef.current = {
      pointerId: event.pointerId,
      startX: point.x,
      startY: point.y,
      originalLeft: left,
      originalTop: top
    }

    event.currentTarget.setPointerCapture(event.pointerId)
    setDragging(true)
  }

  const moveDrag = event => {
    const drag = dragRef.current

    if (!drag || drag.pointerId !== event.pointerId) return

    const point = getPoint(event)

    if (!point) return

    const dx = point.x - drag.startX
    const dy = point.y - drag.startY

    onMove?.({
      x: clamp(drag.originalLeft + dx, 0, 100),
      y: clamp(drag.originalTop + dy, 0, 100)
    })
  }

  const endDrag = event => {
    if (!dragRef.current) return

    if (dragRef.current.pointerId !== event.pointerId) {
      return
    }

    dragRef.current = null
    setDragging(false)
  }

  const startResize = event => {
    if (!editable) return

    event.preventDefault()
    event.stopPropagation()

    const point = getPoint(event)

    if (!point) return

    resizeRef.current = {
      pointerId: event.pointerId,
      startX: point.x,
      startY: point.y,
      originalScale: scale
    }

    event.currentTarget.setPointerCapture(event.pointerId)
    setResizing(true)
  }

  const moveResize = event => {
    const resize = resizeRef.current

    if (!resize || resize.pointerId !== event.pointerId) {
      return
    }

    const point = getPoint(event)

    if (!point) return

    const dx = point.x - resize.startX
    const dy = point.y - resize.startY
    const delta = (dx + dy) / 2

    const newScale = clamp(
      resize.originalScale + delta / 25,
      0.25,
      3
    )

    onScaleChange?.(newScale)
  }

  const endResize = event => {
    if (!resizeRef.current) return

    if (resizeRef.current.pointerId !== event.pointerId) {
      return
    }

    resizeRef.current = null
    setResizing(false)
  }

  const size = (large ? 80 : 56) * scale

  return (
    <div
      className="absolute z-20"
      style={{
        left: `${left}%`,
        top: `${top}%`,
        transform: `translate(-50%, -50%) rotate(${rotation}deg)`,
        width: `${size}px`,
        height: `${size}px`,
        touchAction: 'none',
        cursor: editable
          ? dragging
            ? 'grabbing'
            : 'grab'
          : 'default'
      }}
      onPointerDown={startDrag}
      onPointerMove={moveDrag}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onLostPointerCapture={endDrag}
    >
      <div
        className={`relative h-full w-full rounded-md ${
          editable ? 'border-2 border-dashed border-pink-400' : ''
        }`}
      >
        {imageUrl ? (
          <img
            src={imageUrl}
            alt="Embroidery"
            draggable={false}
            className="pointer-events-none h-full w-full select-none object-contain"
            style={{ filter: hexToFilter(color) }}
          />
        ) : (
          <span className="flex h-full w-full items-center justify-center text-4xl">
            🧵
          </span>
        )}

        {editable && (
          <button
            type="button"
            data-resize-handle="true"
            aria-label="Resize embroidery"
            title="Drag to resize"
            className="absolute -bottom-3 -right-3 z-30 h-6 w-6 rounded-full border-2 border-white bg-pink-600 shadow-md"
            style={{
              cursor: 'nwse-resize',
              touchAction: 'none'
            }}
            onPointerDown={startResize}
            onPointerMove={moveResize}
            onPointerUp={endResize}
            onPointerCancel={endResize}
            onLostPointerCapture={endResize}
          />
        )}
      </div>
    </div>
  )
}

// --------------------------------------------------
// REUSABLE KURTA PREVIEW
// --------------------------------------------------

function KurtaPreview({
  styleId,
  styleName,
  color,
  selectedEmbroidery,
  selectedPosition,
  embroideryColor,
  customizations,
  updatePosition,
  updateScale,
  editable = false,
  large = false
}) {
  const imagePath = kurtaImages[styleId]

  const { recoloredImage, imageError } = useRecoloredKurta(
    imagePath,
    color || '#ffffff'
  )

  const x = Number(customizations?.x ?? 0)
  const y = Number(customizations?.y ?? 0)
  const scale = clamp(
    Number(customizations?.scale ?? 1),
    0.25,
    3
  )
  const rotation = Number(customizations?.rotation ?? 0)

  const embroideryImage =
    selectedEmbroidery?.preview_url ||
    selectedEmbroidery?.image_url ||
    ''

  const baseX = Number(selectedPosition?.coords?.x ?? 50)
  const baseY = Number(selectedPosition?.coords?.y ?? 50)

  const left = clamp(baseX + x, 0, 100)
  const top = clamp(baseY + y, 0, 100)

  return (
    <div
      data-kurta-preview
      className={`relative mx-auto aspect-[3/4] w-full overflow-hidden rounded-2xl border border-pink-100 bg-white ${
        large ? 'max-w-lg' : 'max-w-sm'
      }`}
    >
      {!imageError && (recoloredImage || imagePath) ? (
        <img
          src={recoloredImage || imagePath}
          alt={styleName || 'Selected kurta'}
          draggable={false}
          className="pointer-events-none absolute inset-0 h-full w-full select-none object-contain"
        />
      ) : (
        <div className="absolute inset-0 flex flex-col items-center justify-center bg-pink-50 p-4 text-center">
          <span className="mb-3 text-5xl">👗</span>
          <p className="font-semibold text-pink-800">
            Kurta image not found
          </p>
          <p className="mt-2 text-sm text-pink-600">
            Check the image filename inside public/kurtas.
          </p>
        </div>
      )}

      {selectedEmbroidery && selectedPosition && (
        <DraggableEmbroidery
          imageUrl={embroideryImage}
          color={embroideryColor}
          left={left}
          top={top}
          scale={scale}
          rotation={rotation}
          editable={editable}
          large={large}
          onMove={({ x: newX, y: newY }) => {
            updatePosition?.({
              x: newX - baseX,
              y: newY - baseY
            })
          }}
          onScaleChange={newScale => {
            updateScale?.(newScale)
          }}
        />
      )}

      <div className="pointer-events-none absolute bottom-3 left-3 right-3 rounded-xl bg-white/90 p-2 text-center backdrop-blur-sm">
        <p className="font-semibold text-pink-800">
          {styleName || 'Your Kurta'}
        </p>
      </div>
    </div>
  )
}

// --------------------------------------------------
// MAIN DESIGN STUDIO
// --------------------------------------------------

export function DesignStudio() {
  const {
    currentDesign,
    kurtaStyles,
    fabrics,
    colors,
    embroideryDesigns,
    loadingEmbroideryDesigns,
    embroideryDesignsError,
    loadEmbroideryDesigns,
    positions,
    sizes,
    updateStep,
    updateField,
    updateCustomization,
    resetDesign,
    calculatePrice,
    saveDesign
  } = useDesign()

  const { addToCart } = useCart()
  const { user } = useAuth()

  const [showPreview, setShowPreview] = useState(false)
  const [showSaveModal, setShowSaveModal] = useState(false)
  const [saveName, setSaveName] = useState('')
  const [fabricTexture, setFabricTexture] = useState('')

  const price = calculatePrice()

  const selectedStyle = kurtaStyles.find(
    style => style.id === currentDesign.kurtaStyle
  )

  const selectedFabric = fabrics.find(
    fabric => fabric.id === currentDesign.fabric
  )

  const selectedColor = colors.find(
    color => color.id === currentDesign.color
  )

  const selectedEmbroidery = embroideryDesigns.find(
    embroidery => embroidery.id === currentDesign.embroidery
  )

  const selectedPosition = positions.find(
    position => position.id === currentDesign.position
  )

  const selectedEmbroideryColor =
    currentDesign.customizations?.embroideryColor || '#ec4899'

  useEffect(() => {
    setFabricTexture(selectedFabric?.texture || '')
  }, [selectedFabric])

  // Retain the existing fabric texture state.
  void fabricTexture

  const handleEmbroideryMove = ({ x, y }) => {
    updateCustomization('x', x)
    updateCustomization('y', y)
  }

  const handleEmbroideryScale = scale => {
    updateCustomization('scale', scale)
  }

  // ------------------------------------------------
  // VALIDATION
  // ------------------------------------------------

  const canProceed = () => {
    switch (currentDesign.step) {
      case 1:
        return Boolean(currentDesign.kurtaStyle)
      case 2:
        return Boolean(currentDesign.fabric)
      case 3:
        return Boolean(currentDesign.color)
      case 4:
        return Boolean(currentDesign.embroidery)
      case 5:
        return Boolean(currentDesign.position)
      case 6:
      case 7:
        return true
      default:
        return false
    }
  }

  const handleNext = () => {
    if (!canProceed()) {
      toast.error('Please select an option first.')
      return
    }

    if (currentDesign.step < 7) {
      updateStep(currentDesign.step + 1)
    }
  }

  const handlePrev = () => {
    if (currentDesign.step > 1) {
      updateStep(currentDesign.step - 1)
    }
  }

  // ------------------------------------------------
  // SAVE DESIGN
  // ------------------------------------------------

  const handleSaveDesign = async () => {
    if (!saveName.trim()) {
      toast.error('Please enter a name for your design.')
      return
    }

    if (!user?.id) {
      toast.error('Please login to save your design.')
      return
    }

    if (
      !selectedStyle ||
      !selectedColor ||
      !selectedEmbroidery ||
      !selectedPosition
    ) {
      toast.error(
        'Please complete all design selections before saving.'
      )
      return
    }

    try {
      toast.loading('Preparing your design preview...', {
        id: 'save-design-preview'
      })

      // 1. Generate an image of the customized kurta.
      const previewBlob = await createCustomizedKurtaImage({
        imagePath: kurtaImages[selectedStyle.id],
        color: selectedColor.hex || '#ffffff',
        embroideryImageUrl:
          selectedEmbroidery.preview_url ||
          selectedEmbroidery.image_url ||
          '',
        embroideryColor: selectedEmbroideryColor,
        position: selectedPosition,
        customizations: currentDesign.customizations,
        styleName: selectedStyle.name
      })

      if (!previewBlob) {
        throw new Error('Could not generate the design preview.')
      }

      // 2. Upload the preview to Supabase Storage.
      const { supabase } = await import('../lib/supabase')

      const uniqueId =
        globalThis.crypto?.randomUUID
          ? globalThis.crypto.randomUUID()
          : `${Date.now()}-${Math.random().toString(36).slice(2)}`

      const fileName = `${user.id}/${uniqueId}-design.png`

      const { error: uploadError } = await supabase.storage
        .from('design-previews')
        .upload(fileName, previewBlob, {
          contentType: 'image/png',
          upsert: false
        })

      if (uploadError) {
        throw uploadError
      }

      // 3. Get the uploaded image URL.
      const { data: imageData } = supabase.storage
        .from('design-previews')
        .getPublicUrl(fileName)

      const previewImageUrl = imageData?.publicUrl

      if (!previewImageUrl) {
        throw new Error('Could not get the preview image URL.')
      }

      // 4. Save the design together with the preview URL.
      const savedDesign = await saveDesign(
        saveName.trim(),
        previewImageUrl
      )

      if (!savedDesign?.id) {
        throw new Error('The design could not be saved.')
      }

      toast.success('Design saved to My Collection!', {
        id: 'save-design-preview'
      })

      setShowPreview(false)
      setShowSaveModal(false)
      setSaveName('')
    } catch (error) {
      console.error('Error saving design:', error)

      toast.error(
        error?.message || 'Failed to save your design.',
        { id: 'save-design-preview' }
      )
    }
  }

  // ------------------------------------------------
  // ADD DESIGN TO CART — FIX FOR STEP 7 ERROR
  // ------------------------------------------------

  const handleAddToCart = async () => {
    if (!user?.id) {
      toast.error('Please login to add your design to the cart.')
      return
    }

    if (
      !selectedStyle ||
      !selectedColor ||
      !selectedEmbroidery ||
      !selectedPosition
    ) {
      toast.error(
        'Please complete all design selections before adding to cart.'
      )
      return
    }

    if (
      Array.isArray(selectedEmbroidery.positions) &&
      !selectedEmbroidery.positions.includes(selectedPosition.id)
    ) {
      toast.error(
        'That position is not available for the selected embroidery.'
      )
      return
    }

    try {
      toast.loading('Preparing your design for the cart...', {
        id: 'add-design-to-cart'
      })

      // Generate the customized PNG using the original kurta artwork.
      const previewBlob = await createCustomizedKurtaImage({
        imagePath: kurtaImages[selectedStyle.id],
        color: selectedColor.hex || '#ffffff',
        embroideryImageUrl:
          selectedEmbroidery.preview_url ||
          selectedEmbroidery.image_url ||
          '',
        embroideryColor: selectedEmbroideryColor,
        position: selectedPosition,
        customizations: currentDesign.customizations,
        styleName: selectedStyle.name
      })

      if (!previewBlob) {
        throw new Error('Could not generate the design preview.')
      }

      // Upload the preview to the existing Supabase Storage bucket.
      const { supabase } = await import('../lib/supabase')

      const uniqueId = globalThis.crypto?.randomUUID
        ? globalThis.crypto.randomUUID()
        : `${Date.now()}-${Math.random().toString(36).slice(2)}`

      const fileName = `${user.id}/${uniqueId}-design.png`

      const { error: uploadError } = await supabase.storage
        .from('design-previews')
        .upload(fileName, previewBlob, {
          contentType: 'image/png',
          upsert: false
        })

      if (uploadError) {
        throw uploadError
      }

      const { data: imageData } = supabase.storage
        .from('design-previews')
        .getPublicUrl(fileName)

      const previewImageUrl = imageData?.publicUrl

      if (!previewImageUrl) {
        throw new Error('Could not get the preview image URL.')
      }

      updateField('previewImage', previewImageUrl)

      // Save the design first so the cart can reference its ID.
      const savedDesign = await saveDesign(
        `${selectedStyle.name} - Custom Kurta`,
        previewImageUrl
      )

      if (!savedDesign?.id) {
        throw new Error('Could not save the design for your cart.')
      }

      await addToCart(
        savedDesign.id,
        1,
        currentDesign.size || 'M'
      )

      toast.success('Your kurta was added to the cart! 🛍️', {
        id: 'add-design-to-cart'
      })

      setShowPreview(false)
    } catch (error) {
      console.error('Add to cart error:', error)

      toast.error(
        error?.message || 'Could not add your design to the cart.',
        { id: 'add-design-to-cart' }
      )
    }
  }

  // ------------------------------------------------
  // COMMON CARD STYLE
  // ------------------------------------------------

  const selectedCard = isSelected =>
    'relative p-4 rounded-2xl border-2 transition-all duration-200 ' +
    (
      isSelected
        ? 'border-pink-500 bg-pink-50 shadow-md shadow-pink-100'
        : 'border-pink-100 hover:border-pink-300 hover:bg-pink-50'
    )

  // Shared props keep every preview consistent.
  const previewProps = {
    styleId: selectedStyle?.id,
    styleName: selectedStyle?.name,
    color: selectedColor?.hex,
    selectedEmbroidery,
    selectedPosition,
    embroideryColor: selectedEmbroideryColor,
    customizations: currentDesign.customizations
  }

  return (
    <div className="max-w-7xl mx-auto px-3 md:px-0">
      {/* HEADER */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        className="mb-8"
      >
        <div className="flex items-center justify-between gap-3 mb-6">
          <div>
            <h1 className="font-playfair text-3xl md:text-4xl font-bold bg-gradient-pink-dark bg-clip-text text-transparent">
              Design Studio ✨
            </h1>

            <p className="font-poppins text-pink-500 mt-1">
              Create your dream kurta step by step 🧵
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              if (window.confirm('Reset all your design progress?')) {
                resetDesign()
                setShowPreview(false)
                setShowSaveModal(false)
                setSaveName('')
                toast.success('Design reset successfully.')
              }
            }}
            className="btn-ghost text-sm"
          >
            <RotateCcw className="w-4 h-4 mr-1 inline" />
            Reset
          </button>
        </div>

        {/* DESKTOP STEPS */}
        <div className="hidden md:flex items-center justify-center gap-2 mb-8">
          {steps.map((step, index) => (
            <div key={step.id} className="flex items-center">
              <button
                type="button"
                onClick={() => {
                  if (step.id <= currentDesign.step) {
                    updateStep(step.id)
                  }
                }}
                title={step.label}
                aria-label={step.label}
                className={`step-indicator ${
                  index + 1 < currentDesign.step
                    ? 'step-completed'
                    : index + 1 === currentDesign.step
                      ? 'step-active'
                      : 'step-pending'
                }`}
              >
                {index + 1 < currentDesign.step
                  ? <Check className="w-5 h-5" />
                  : step.icon}
              </button>

              {index < steps.length - 1 && (
                <div className="step-connector" />
              )}
            </div>
          ))}
        </div>

        {/* MOBILE STEPS */}
        <div className="md:hidden overflow-x-auto pb-3">
          <div className="flex gap-2 min-w-max">
            {steps.map((step, index) => (
              <button
                type="button"
                key={step.id}
                onClick={() => {
                  if (step.id <= currentDesign.step) {
                    updateStep(step.id)
                  }
                }}
                className={`flex items-center gap-1 px-3 py-2 rounded-full ${
                  index + 1 < currentDesign.step
                    ? 'bg-pink-400 text-white'
                    : index + 1 === currentDesign.step
                      ? 'bg-pink-600 text-white'
                      : 'bg-pink-100 text-pink-400'
                }`}
              >
                <span>{step.icon}</span>
                <span className="font-poppins text-sm whitespace-nowrap">
                  {step.label}
                </span>
              </button>
            ))}
          </div>
        </div>
      </motion.div>

      {/* MAIN LAYOUT */}
      <div className="grid lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <AnimatePresence mode="wait">
            <motion.section
              key={currentDesign.step}
              initial={{ opacity: 0, x: 15 }}
              animate={{ opacity: 1, x: 0 }}
              exit={{ opacity: 0, x: -15 }}
              transition={{ duration: 0.2 }}
              className="card-elevated p-4 md:p-6"
            >
              <h2 className="font-playfair text-2xl font-bold text-pink-800 mb-6">
                {steps[currentDesign.step - 1]?.icon}{' '}
                Step {currentDesign.step}:{' '}
                {steps[currentDesign.step - 1]?.label}
              </h2>

              {/* STEP 1: KURTA STYLE */}
              {currentDesign.step === 1 && (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {kurtaStyles.map(style => {
                    const isSelected =
                      currentDesign.kurtaStyle === style.id

                    return (
                      <motion.button
                        type="button"
                        key={style.id}
                        onClick={() => updateField('kurtaStyle', style.id)}
                        whileHover={{ y: -3 }}
                        whileTap={{ scale: 0.98 }}
                        className={selectedCard(isSelected)}
                        aria-pressed={isSelected}
                      >
                        <div className="relative aspect-[3/4] w-full mb-3 rounded-xl overflow-hidden bg-white">
                          <img
                            src={kurtaImages[style.id]}
                            alt={style.name}
                            loading="lazy"
                            className="w-full h-full object-contain"
                            onError={event => {
                              event.currentTarget.style.display = 'none'
                              event.currentTarget.parentElement.classList.add(
                                'bg-pink-50'
                              )
                            }}
                          />

                          {isSelected && (
                            <span className="absolute top-2 right-2 bg-pink-500 text-white rounded-full p-1">
                              <Check className="w-5 h-5" />
                            </span>
                          )}
                        </div>

                        <h3 className="font-playfair font-bold text-pink-800">
                          {style.name}
                        </h3>

                        <p className="font-poppins text-xs md:text-sm text-pink-500 mt-1">
                          {style.description}
                        </p>

                        <p className="font-poppins font-semibold text-pink-600 mt-2">
                          ₹{style.price}
                        </p>
                      </motion.button>
                    )
                  })}
                </div>
              )}

              {/* STEP 2: FABRIC */}
              {currentDesign.step === 2 && (
                <div className="grid grid-cols-2 md:grid-cols-3 gap-4">
                  {fabrics.map(fabric => {
                    const isSelected =
                      currentDesign.fabric === fabric.id

                    return (
                      <button
                        type="button"
                        key={fabric.id}
                        onClick={() => updateField('fabric', fabric.id)}
                        className={selectedCard(isSelected)}
                        aria-pressed={isSelected}
                      >
                        
<div className="aspect-square rounded-xl overflow-hidden mb-3 bg-gradient-to-br from-pink-100 to-pink-200 flex items-center justify-center">
  {fabric.image_url ? (
    <img
      src={fabric.image_url}
      alt={`${fabric.name} fabric`}
      loading="lazy"
      className="h-full w-full object-cover"
      onError={(event) => {
        event.currentTarget.style.display = 'none'
      }}
    />
  ) : (
    <span className="text-sm text-pink-500">
      No image uploaded
    </span>
  )}
</div>


                        <h3 className="font-playfair font-bold text-pink-800">
                          {fabric.name}
                        </h3>

                        <p className="text-sm text-pink-500 mt-1">
                          {fabric.description}
                        </p>

                        <p className="font-semibold text-pink-600 mt-2">
                          {fabric.price > 0
                            ? `+₹${fabric.price}`
                            : 'Included'}
                        </p>
                      </button>
                    )
                  })}
                </div>
              )}

              {/* STEP 3: COLOR AND LIVE PREVIEW */}
              {currentDesign.step === 3 && (
                <div>
                  <p className="text-pink-600 mb-4">
                    Choose your preferred kurta color.
                  </p>

                  <div className="grid grid-cols-4 md:grid-cols-6 gap-4">
                    {colors.map(color => {
                      const isSelected =
                        currentDesign.color === color.id

                      return (
                        <button
                          type="button"
                          key={color.id}
                          onClick={() => updateField('color', color.id)}
                          className="flex flex-col items-center gap-2"
                          aria-pressed={isSelected}
                          title={color.name}
                        >
                          <span
                            className={`w-12 h-12 md:w-14 md:h-14 rounded-full border-2 flex items-center justify-center ${
                              isSelected
                                ? 'border-pink-500 ring-4 ring-pink-200'
                                : 'border-gray-200'
                            }`}
                            style={{ backgroundColor: color.hex }}
                          >
                            {isSelected && (
                              <Check
                                className={`w-6 h-6 ${
                                  ['#ffffff', '#fbbf24', '#fef3c7']
                                    .includes(color.hex?.toLowerCase())
                                    ? 'text-pink-700'
                                    : 'text-white'
                                }`}
                              />
                            )}
                          </span>

                          <span className="text-xs md:text-sm text-pink-700">
                            {color.name}
                          </span>
                        </button>
                      )
                    })}
                  </div>

                  <div className="mt-8">
                    <h3 className="font-playfair font-bold text-pink-800 mb-3">
                      Current kurta
                    </h3>

                    <KurtaPreview
                      {...previewProps}
                      editable={Boolean(
                        selectedEmbroidery && selectedPosition
                      )}
                      updatePosition={handleEmbroideryMove}
                      updateScale={handleEmbroideryScale}
                    />

                    <p className="text-xs text-pink-500 text-center mt-2">
                      Select embroidery and a position to drag or resize it.
                    </p>
                  </div>
                </div>
              )}

              {/* STEP 4: EMBROIDERY */}
              {currentDesign.step === 4 && (
                <div className="space-y-4">
                  {loadingEmbroideryDesigns && (
                    <div className="py-12 text-center">
                      <div className="w-10 h-10 border-4 border-pink-200 border-t-pink-500 rounded-full animate-spin mx-auto mb-4" />
                      <p className="font-poppins text-pink-500">
                        Loading embroidery designs...
                      </p>
                    </div>
                  )}

                  {!loadingEmbroideryDesigns &&
                    embroideryDesignsError && (
                      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-6 text-center">
                        <p className="font-semibold text-rose-700">
                          Could not load embroidery designs
                        </p>

                        <p className="text-sm text-rose-500 mt-2">
                          {embroideryDesignsError}
                        </p>

                        <button
                          type="button"
                          onClick={loadEmbroideryDesigns}
                          className="btn-secondary mt-4"
                        >
                          <RotateCcw className="w-4 h-4 inline mr-2" />
                          Try Again
                        </button>
                      </div>
                    )}

                  {!loadingEmbroideryDesigns &&
                    !embroideryDesignsError &&
                    embroideryDesigns.length === 0 && (
                      <div className="rounded-2xl border border-pink-100 bg-pink-50 p-8 text-center">
                        <span className="text-5xl">🧵</span>

                        <h3 className="font-playfair font-bold text-pink-800 mt-3">
                          No embroidery designs available
                        </h3>

                        <p className="font-poppins text-sm text-pink-500 mt-2">
                          Active embroidery designs added by the admin will appear here.
                        </p>
                      </div>
                    )}

                  {!loadingEmbroideryDesigns &&
                    !embroideryDesignsError &&
                    embroideryDesigns.map(embroidery => {
                      const isSelected =
                        currentDesign.embroidery === embroidery.id

                      const embroideryImage =
                        embroidery.preview_url ||
                        embroidery.image_url ||
                        ''

                      return (
                        <button
                          type="button"
                          key={embroidery.id}
                          onClick={() => {
                            updateField('embroidery', embroidery.id)
                            updateField('position', null)
                          }}
                          className={`w-full flex items-center gap-4 p-4 rounded-2xl border-2 text-left transition-all ${
                            isSelected
                              ? 'border-pink-500 bg-pink-50 shadow-sm'
                              : 'border-pink-100 hover:border-pink-300 hover:bg-pink-50'
                          }`}
                          aria-pressed={isSelected}
                        >
                          <span className="w-20 h-20 shrink-0 rounded-xl bg-white border border-pink-100 overflow-hidden flex items-center justify-center">
                            {embroideryImage ? (
                              <img
                                src={embroideryImage}
                                alt={embroidery.name}
                                loading="lazy"
                                className="w-full h-full object-contain p-2"
                              />
                            ) : (
                              <span className="text-4xl">🧵</span>
                            )}
                          </span>

                          <span className="flex-1 min-w-0">
                            <span className="block font-playfair font-bold text-pink-800">
                              {embroidery.name}
                            </span>

                            <span className="block text-sm text-pink-500">
                              {embroidery.category}
                            </span>

                            {embroidery.description && (
                              <span className="block text-xs text-gray-500 mt-1">
                                {embroidery.description}
                              </span>
                            )}

                            <span className="block text-xs text-gray-500 mt-2">
                              Positions:{' '}
                              {(embroidery.positions || [])
                                .map(id =>
                                  positions.find(
                                    position => position.id === id
                                  )?.name
                                )
                                .filter(Boolean)
                                .join(', ') || 'Not specified'}
                            </span>
                          </span>

                          <span className="shrink-0 text-right">
                            <span className="block font-semibold text-pink-600">
                              +₹{Number(embroidery.price || 0)}
                            </span>

                            {isSelected && (
                              <span className="mt-2 inline-flex w-6 h-6 items-center justify-center rounded-full bg-pink-500 text-white">
                                <Check className="w-4 h-4" />
                              </span>
                            )}
                          </span>
                        </button>
                      )
                    })}
                </div>
              )}

              {/* STEP 5: EMBROIDERY POSITION */}
              {currentDesign.step === 5 && (
                <div>
                  <p className="text-pink-600 mb-5">
                    Select where you want the embroidery.
                  </p>

                  <div className="grid sm:grid-cols-2 gap-3 mb-6">
                    {positions
                      .filter(position =>
                        selectedEmbroidery?.positions?.includes(position.id)
                      )
                      .map(position => {
                        const isSelected =
                          currentDesign.position === position.id

                        return (
                          <button
                            type="button"
                            key={position.id}
                            onClick={() =>
                              updateField('position', position.id)
                            }
                            className={`p-4 rounded-xl border-2 text-left ${
                              isSelected
                                ? 'border-pink-500 bg-pink-50'
                                : 'border-pink-100 hover:border-pink-300'
                            }`}
                            aria-pressed={isSelected}
                          >
                            <span className="flex items-center justify-between">
                              <span className="font-semibold text-pink-800">
                                📍 {position.name}
                              </span>

                              {isSelected && (
                                <Check className="w-5 h-5 text-pink-500" />
                              )}
                            </span>
                          </button>
                        )
                      })}
                  </div>

                  {selectedEmbroidery &&
                    positions.filter(position =>
                      selectedEmbroidery.positions?.includes(position.id)
                    ).length === 0 && (
                      <p className="text-sm text-rose-600 mb-4">
                        No positions are configured for this embroidery design.
                      </p>
                    )}

                  <KurtaPreview
                    {...previewProps}
                    editable
                    updatePosition={handleEmbroideryMove}
                    updateScale={handleEmbroideryScale}
                    large
                  />

                  <p className="text-xs text-center text-pink-500 mt-3">
                    Drag the embroidery to reposition it. Use the corner handle to resize.
                  </p>
                </div>
              )}

              {/* STEP 6: CUSTOMIZE */}
              {currentDesign.step === 6 && (
                <div className="space-y-8">
                  {/* SIZE */}
                  <div>
                    <h3 className="font-playfair font-bold text-pink-800 mb-4">
                      Size & Fit
                    </h3>

                    <div className="flex flex-wrap gap-2">
                      {sizes.map(size => (
                        <button
                          type="button"
                          key={size}
                          onClick={() => updateField('size', size)}
                          className={`px-4 py-2 rounded-xl font-medium ${
                            currentDesign.size === size
                              ? 'bg-pink-500 text-white'
                              : 'bg-pink-50 text-pink-700 hover:bg-pink-100'
                          }`}
                          aria-pressed={currentDesign.size === size}
                        >
                          {size}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* EMBROIDERY COLOR */}
                  <div>
                    <h3 className="font-playfair font-bold text-pink-800 mb-4">
                      Embroidery Color
                    </h3>

                    <div className="grid grid-cols-6 gap-3">
                      {embroideryColors.map(color => (
                        <button
                          type="button"
                          key={color}
                          onClick={() =>
                            updateCustomization('embroideryColor', color)
                          }
                          className={`w-10 h-10 rounded-full border-2 flex items-center justify-center ${
                            selectedEmbroideryColor === color
                              ? 'border-pink-500 ring-2 ring-pink-200'
                              : 'border-gray-200'
                          }`}
                          style={{ backgroundColor: color }}
                          aria-label={`Embroidery color ${color}`}
                          aria-pressed={
                            selectedEmbroideryColor === color
                          }
                        >
                          {selectedEmbroideryColor === color && (
                            <Check
                              className={`w-5 h-5 ${
                                color === '#ffffff' || color === '#fbbf24'
                                  ? 'text-pink-700'
                                  : 'text-white'
                              }`}
                            />
                          )}
                        </button>
                      ))}
                    </div>
                  </div>

                  {/* TRANSFORM */}
                  <div>
                    <h3 className="font-playfair font-bold text-pink-800 mb-4">
                      Transform Embroidery
                    </h3>

                    <div className="grid sm:grid-cols-2 gap-5">
                      <div>
                        <label className="block text-sm text-pink-700 mb-2">
                          Scale:{' '}
                          {Number(
                            currentDesign.customizations?.scale ?? 1
                          ).toFixed(1)}x
                        </label>

                        <input
                          type="range"
                          min="0.5"
                          max="2"
                          step="0.1"
                          value={currentDesign.customizations?.scale ?? 1}
                          onChange={event =>
                            updateCustomization(
                              'scale',
                              Number(event.target.value)
                            )
                          }
                          className="w-full accent-pink-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm text-pink-700 mb-2">
                          Rotation:{' '}
                          {currentDesign.customizations?.rotation ?? 0}°
                        </label>

                        <input
                          type="range"
                          min="-180"
                          max="180"
                          step="5"
                          value={
                            currentDesign.customizations?.rotation ?? 0
                          }
                          onChange={event =>
                            updateCustomization(
                              'rotation',
                              Number(event.target.value)
                            )
                          }
                          className="w-full accent-pink-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm text-pink-700 mb-2">
                          Horizontal Position
                        </label>

                        <input
                          type="range"
                          min="-30"
                          max="30"
                          step="1"
                          value={currentDesign.customizations?.x ?? 0}
                          onChange={event =>
                            updateCustomization(
                              'x',
                              Number(event.target.value)
                            )
                          }
                          className="w-full accent-pink-500"
                        />
                      </div>

                      <div>
                        <label className="block text-sm text-pink-700 mb-2">
                          Vertical Position
                        </label>

                        <input
                          type="range"
                          min="-30"
                          max="30"
                          step="1"
                          value={currentDesign.customizations?.y ?? 0}
                          onChange={event =>
                            updateCustomization(
                              'y',
                              Number(event.target.value)
                            )
                          }
                          className="w-full accent-pink-500"
                        />
                      </div>
                    </div>
                  </div>

                  {/* LIVE PREVIEW */}
                  <div>
                    <h3 className="font-playfair font-bold text-pink-800 mb-4">
                      Live Preview
                    </h3>

                    <KurtaPreview
                      {...previewProps}
                      editable
                      updatePosition={handleEmbroideryMove}
                      updateScale={handleEmbroideryScale}
                      large
                    />
                  </div>
                </div>
              )}

              {/* STEP 7: FINAL PREVIEW */}
              {currentDesign.step === 7 && (
                <div className="space-y-6">
                  <KurtaPreview
                    {...previewProps}
                    large
                  />

                  <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                    <div className="rounded-xl bg-pink-50 p-4">
                      <p className="text-sm text-pink-500">Kurta</p>
                      <p className="font-bold text-pink-800">
                        {selectedStyle?.name || 'Not selected'}
                      </p>
                    </div>

                    <div className="rounded-xl bg-pink-50 p-4">
                      <p className="text-sm text-pink-500">Fabric</p>
                      <p className="font-bold text-pink-800">
                        {selectedFabric?.name || 'Not selected'}
                      </p>
                    </div>

                    <div className="rounded-xl bg-pink-50 p-4">
                      <p className="text-sm text-pink-500">Size</p>
                      <p className="font-bold text-pink-800">
                        {currentDesign.size || 'M'}
                      </p>
                    </div>

                    <div className="rounded-xl bg-pink-50 p-4">
                      <p className="text-sm text-pink-500">Embroidery</p>
                      <p className="font-bold text-pink-800">
                        {selectedEmbroidery?.name || 'Not selected'}
                      </p>
                    </div>

                    <div className="rounded-xl bg-pink-50 p-4">
                      <p className="text-sm text-pink-500">Position</p>
                      <p className="font-bold text-pink-800">
                        {selectedPosition?.name || 'Not selected'}
                      </p>
                    </div>

                    <div className="rounded-xl bg-pink-50 p-4">
                      <p className="text-sm text-pink-500">Total Price</p>
                      <p className="font-bold text-pink-700 text-xl">
                        ₹{price.total}
                      </p>
                    </div>
                  </div>

                  <button
                    type="button"
                    onClick={() => setShowPreview(true)}
                    className="btn-secondary w-full"
                  >
                    <Maximize2 className="w-4 h-4 inline mr-2" />
                    Open Full Preview
                  </button>
                </div>
              )}
            </motion.section>
          </AnimatePresence>

          {/* NAVIGATION */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              onClick={handlePrev}
              disabled={currentDesign.step === 1}
              className="btn-secondary disabled:opacity-40"
            >
              <ChevronLeft className="w-4 h-4 inline mr-1" />
              Back
            </button>

            <span className="text-sm text-pink-500">
              Step {currentDesign.step} of 7
            </span>

            {currentDesign.step < 7 ? (
              <button
                type="button"
                onClick={handleNext}
                disabled={!canProceed()}
                className="btn-primary disabled:opacity-40"
              >
                Next
                <ChevronRight className="w-4 h-4 inline ml-1" />
              </button>
            ) : (
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={() => setShowSaveModal(true)}
                  className="btn-secondary"
                >
                  <Save className="w-4 h-4 inline mr-1" />
                  Save
                </button>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="btn-primary"
                >
                  <Heart className="w-4 h-4 inline mr-1" />
                  Cart
                </button>
              </div>
            )}
          </div>
        </div>

        {/* RIGHT SIDEBAR */}
        <aside className="space-y-6">
          <div className="card-elevated p-5 lg:sticky lg:top-24">
            <h3 className="font-playfair text-xl font-bold text-pink-800 mb-5">
              💰 Price Summary
            </h3>

            <div className="space-y-3 text-sm">
              <div className="flex justify-between gap-2">
                <span className="text-gray-600">Kurta Base</span>
                <span className="font-semibold text-pink-700">
                  ₹{price.basePrice}
                </span>
              </div>

              <div className="flex justify-between gap-2">
                <span className="text-gray-600">Fabric</span>
                <span className="font-semibold text-pink-700">
                  +₹{price.fabricPrice}
                </span>
              </div>

              <div className="flex justify-between gap-2">
                <span className="text-gray-600">Embroidery</span>
                <span className="font-semibold text-pink-700">
                  +₹{price.embroideryPrice}
                </span>
              </div>

              <div className="flex justify-between gap-2">
                <span className="text-gray-600">Customization</span>
                <span className="font-semibold text-pink-700">
                  +₹{price.customizationPrice}
                </span>
              </div>

              <div className="border-t border-pink-100 pt-4 flex justify-between gap-2">
                <span className="font-bold text-pink-800">Total</span>
                <span className="font-playfair font-bold text-xl text-pink-700">
                  ₹{price.total}
                </span>
              </div>
            </div>
          </div>

          <div className="card-elevated p-5">
            <h3 className="font-playfair text-xl font-bold text-pink-800 mb-4">
              💡 Design Tips
            </h3>

            <ul className="space-y-3 text-sm text-pink-600">
              <li>✨ Cotton works well for everyday wear.</li>
              <li>🌸 Floral embroidery suits many styles.</li>
              <li>💎 Contrast embroidery adds visual detail.</li>
              <li>📍 Neck and chest are popular positions.</li>
              <li>👗 Choose the style before selecting fabric.</li>
            </ul>
          </div>
        </aside>
      </div>

      {/* FULL PREVIEW MODAL */}
      <AnimatePresence>
        {showPreview && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/60 backdrop-blur-sm flex items-center justify-center p-3"
            onClick={() => setShowPreview(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white w-full max-w-2xl max-h-[95vh] overflow-y-auto rounded-3xl p-5 md:p-7"
              onClick={event => event.stopPropagation()}
            >
              <div className="flex items-center justify-between mb-5">
                <h2 className="font-playfair text-2xl font-bold text-pink-800">
                  Final Preview 👗
                </h2>

                <button
                  type="button"
                  onClick={() => setShowPreview(false)}
                  className="p-2 rounded-xl hover:bg-pink-50 text-pink-600"
                  aria-label="Close preview"
                >
                  <Minimize2 className="w-5 h-5" />
                </button>
              </div>

              <KurtaPreview {...previewProps} large />

              <div className="text-center mt-5">
                <p className="font-playfair text-2xl font-bold text-pink-700">
                  ₹{price.total}
                </p>

                <p className="text-sm text-pink-500 mt-1">
                  Size: {currentDesign.size || 'M'}
                </p>
              </div>

              <div className="flex gap-3 mt-5">
                <button
                  type="button"
                  onClick={() => setShowSaveModal(true)}
                  className="btn-secondary flex-1"
                >
                  <Save className="w-4 h-4 inline mr-1" />
                  Save
                </button>

                <button
                  type="button"
                  onClick={handleAddToCart}
                  className="btn-primary flex-1"
                >
                  <Heart className="w-4 h-4 inline mr-1" />
                  Add to Cart
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* SAVE DESIGN MODAL */}
      <AnimatePresence>
        {showSaveModal && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[60] bg-black/50 backdrop-blur-sm flex items-center justify-center p-4"
            onClick={() => setShowSaveModal(false)}
          >
            <motion.div
              initial={{ scale: 0.95, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.95, opacity: 0 }}
              className="bg-white rounded-3xl p-6 w-full max-w-md"
              onClick={event => event.stopPropagation()}
            >
              <h2 className="font-playfair text-2xl font-bold text-pink-800 text-center mb-5">
                Save Your Design 💖
              </h2>

              <label
                htmlFor="design-name"
                className="block text-sm font-medium text-pink-700 mb-2"
              >
                Design name
              </label>

              <input
                id="design-name"
                type="text"
                value={saveName}
                onChange={event => setSaveName(event.target.value)}
                placeholder="e.g. Pink Floral Kurta"
                className="input-field w-full mb-5"
                autoFocus
                maxLength={100}
              />

              <div className="flex gap-3">
                <button
                  type="button"
                  onClick={() => {
                    setShowSaveModal(false)
                    setSaveName('')
                  }}
                  className="btn-secondary flex-1"
                >
                  Cancel
                </button>

                <button
                  type="button"
                  onClick={handleSaveDesign}
                  disabled={!saveName.trim()}
                  className="btn-primary flex-1 disabled:opacity-50"
                >
                  <Save className="w-4 h-4 inline mr-1" />
                  Save Design
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}