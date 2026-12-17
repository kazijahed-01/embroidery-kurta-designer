import { useEffect, useRef } from 'react'

const KURTA_IMAGES = {
  straight: '/kurtas/kurta-collection1.png',
  anarkali: '/kurtas/kurta-collection2.png',
  'a-line': '/kurtas/kurta-collection3.png',
  short: '/kurtas/kurta-collection4.png',
  long: '/kurtas/kurta-collection5.png',
  western: '/kurtas/kurta-collection6.png'
}

const POSITION_COORDS = {
  neck: { x: 50, y: 15 },
  chest: { x: 50, y: 35 },
  sleeves: { x: 15, y: 40 },
  front: { x: 50, y: 55 },
  back: { x: 50, y: 55 },
  bottom: { x: 50, y: 85 }
}

const EMBROIDERY_FILTERS = {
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

function loadImage(src, crossOrigin = false) {
  return new Promise((resolve, reject) => {
    const image = new Image()

    if (crossOrigin) {
      image.crossOrigin = 'anonymous'
    }

    image.onload = () => resolve(image)
    image.onerror = () => reject(
      new Error(`Could not load image: ${src}`)
    )

    image.src = src
  })
}

function recolorGarment(image, hexColor, width, height) {
  const offscreen = document.createElement('canvas')
  offscreen.width = width
  offscreen.height = height

  const ctx = offscreen.getContext('2d', {
    willReadFrequently: true
  })

  if (!ctx) {
    throw new Error('Could not create the garment canvas.')
  }

  const scale = Math.min(
    (width - 40) / image.naturalWidth,
    (height - 70) / image.naturalHeight
  )

  const drawWidth = image.naturalWidth * scale
  const drawHeight = image.naturalHeight * scale
  const left = (width - drawWidth) / 2
  const top = (height - drawHeight) / 2 - 10

  ctx.drawImage(
    image,
    left,
    top,
    drawWidth,
    drawHeight
  )

  // Recolor non-transparent pixels while preserving shading.
  // Transparent PNG garment images work best.
  try {
    const imageData = ctx.getImageData(
      0,
      0,
      width,
      height
    )

    const pixels = imageData.data

    const safeHex = /^#[0-9a-f]{6}$/i.test(hexColor || '')
      ? hexColor
      : '#f472b6'

    const rgb = {
      r: parseInt(safeHex.slice(1, 3), 16),
      g: parseInt(safeHex.slice(3, 5), 16),
      b: parseInt(safeHex.slice(5, 7), 16)
    }

    for (let i = 0; i < pixels.length; i += 4) {
      if (pixels[i + 3] === 0) continue

      const brightness = (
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
  } catch (error) {
    console.warn(
      'Could not recolor the garment image:',
      error
    )
  }

  return offscreen
}

export default function Kurta3DPreview({
  styleId = 'straight',
  color = '#f472b6',
  fabricName = 'Cotton',
  embroideryImageUrl = '',
  embroideryColor = '#ec4899',
  position = null,
  customizations = {},
  height = 460,
  className = ''
}) {
  const canvasRef = useRef(null)

  useEffect(() => {
    let cancelled = false

    const canvas = canvasRef.current
    const ctx = canvas?.getContext('2d')

    if (!canvas || !ctx) {
      return undefined
    }

    const width = 600
    const canvasHeight = 800

    canvas.width = width
    canvas.height = canvasHeight

    const drawPreview = async () => {
      // Keep the same soft background as the original preview.
      ctx.clearRect(0, 0, width, canvasHeight)
      ctx.fillStyle = '#fff7fb'
      ctx.fillRect(0, 0, width, canvasHeight)

      const imagePath =
        KURTA_IMAGES[styleId] ||
        KURTA_IMAGES.straight

      let garmentImage

      try {
        garmentImage = await loadImage(imagePath)
      } catch (error) {
        if (cancelled) return

        console.error('Could not load kurta image:', error)

        ctx.fillStyle = '#831843'
        ctx.textAlign = 'center'
        ctx.font = 'bold 24px sans-serif'
        ctx.fillText(
          'Kurta image not found',
          width / 2,
          canvasHeight / 2
        )
        return
      }

      if (cancelled) return

      let garmentCanvas

      try {
        garmentCanvas = recolorGarment(
          garmentImage,
          color,
          width,
          canvasHeight
        )
      } catch (error) {
        console.error('Could not prepare kurta image:', error)
        garmentCanvas = garmentImage
      }

      if (cancelled) return

      if (garmentCanvas === garmentImage) {
        const scale = Math.min(
          (width - 40) / garmentImage.naturalWidth,
          (canvasHeight - 70) / garmentImage.naturalHeight
        )

        const drawWidth = garmentImage.naturalWidth * scale
        const drawHeight = garmentImage.naturalHeight * scale

        ctx.drawImage(
          garmentImage,
          (width - drawWidth) / 2,
          (canvasHeight - drawHeight) / 2 - 10,
          drawWidth,
          drawHeight
        )
      } else {
        ctx.drawImage(garmentCanvas, 0, 0)
      }

      // Draw the selected embroidery over the garment.
      const coords =
        position?.coords ||
        POSITION_COORDS[
          typeof position === 'string'
            ? position
            : position?.id
        ]

      if (coords) {
        const customX = Number(customizations?.x) || 0
        const customY = Number(customizations?.y) || 0

        const scale = Math.max(
          0.25,
          Math.min(
            3,
            Number(customizations?.scale) || 1
          )
        )

        const rotation =
          (Number(customizations?.rotation) || 0) *
          Math.PI / 180

        const x = (
          (Number(coords.x) + customX) / 100
        ) * width

        const y = (
          (Number(coords.y) + customY) / 100
        ) * canvasHeight

        ctx.save()
        ctx.translate(x, y)
        ctx.rotate(rotation)

        const embroiderySize = 90 * scale

        if (embroideryImageUrl) {
          try {
            const embroideryImage = await loadImage(
              embroideryImageUrl,
              true
            )

            if (cancelled) {
              ctx.restore()
              return
            }

            const filter =
              EMBROIDERY_FILTERS[
                String(embroideryColor).toLowerCase()
              ] || 'none'

            ctx.filter = filter

            ctx.drawImage(
              embroideryImage,
              -embroiderySize / 2,
              -embroiderySize / 2,
              embroiderySize,
              embroiderySize
            )

            ctx.filter = 'none'
          } catch (error) {
            console.warn(
              'Could not load embroidery image:',
              error
            )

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

      // Add a discreet design label at the bottom.
      ctx.fillStyle = 'rgba(255,255,255,0.92)'
      ctx.fillRect(20, 750, 560, 35)

      ctx.fillStyle = '#831843'
      ctx.font = 'bold 20px sans-serif'
      ctx.textAlign = 'center'
      ctx.textBaseline = 'middle'
      ctx.fillText(
        styleId
          ? styleId.replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase())
          : 'Your Kurta',
        300,
        767
      )

      // Material name is retained for accessibility and future styling.
      canvas.setAttribute(
        'aria-label',
        `${fabricName} kurta preview`
      )
    }

    drawPreview().catch((error) => {
      console.error('Preview rendering failed:', error)
    })

    return () => {
      cancelled = true
    }
  }, [
    styleId,
    color,
    fabricName,
    embroideryImageUrl,
    embroideryColor,
    position?.id,
    position?.coords?.x,
    position?.coords?.y,
    typeof position === 'string' ? position : '',
    customizations?.x,
    customizations?.y,
    customizations?.scale,
    customizations?.rotation
  ])

  return (
    <div
      className={`relative w-full overflow-hidden rounded-2xl border border-pink-100 bg-white ${className}`}
      style={{
        height,
        minHeight: 320
      }}
    >
      <canvas
        ref={canvasRef}
        className="block h-full w-full"
        aria-label="Kurta design preview"
        role="img"
      />

      <div className="pointer-events-none absolute bottom-3 left-1/2 -translate-x-1/2 whitespace-nowrap rounded-full border border-pink-100 bg-white/90 px-4 py-2 text-xs text-pink-600 shadow-sm">
        Live design preview
      </div>
    </div>
  )
}