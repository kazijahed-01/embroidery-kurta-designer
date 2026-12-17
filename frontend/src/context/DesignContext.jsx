import {
  createContext,
  useContext,
  useState,
  useCallback,
  useEffect
} from 'react'

import { supabase } from '../lib/supabase'
import { useAuth } from './AuthContext'

const DesignContext = createContext(null)

const API_URL =
  import.meta.env.VITE_API_URL ||
  'http://localhost:5000/api'

// ============================================================
// KURTA STYLES
// ============================================================

const defaultKurtaStyles = [
  {
    id: 'straight',
    name: 'Straight Kurta',
    icon: '👗',
    description: 'Classic straight cut',
    price: 799
  },
  {
    id: 'anarkali',
    name: 'Anarkali',
    icon: '💃',
    description: 'Flared frock style',
    price: 999
  },
  {
    id: 'a-line',
    name: 'A-Line',
    icon: '📐',
    description: 'Flattering A-shape',
    price: 899
  },
  {
    id: 'short',
    name: 'Short Kurti',
    icon: '👚',
    description: 'Trendy short length',
    price: 699
  },
  {
    id: 'long',
    name: 'Long Kurta',
    icon: '👘',
    description: 'Elegant long length',
    price: 899
  },
  {
    id: 'western',
    name: 'Western Kurti',
    icon: '🌟',
    description: 'Modern fusion style',
    price: 799
  }
]

// ============================================================
// FABRICS
// ============================================================

const defaultFabrics = [
  {
    id: 'cotton',
    name: 'Cotton',
    icon: '☁️',
    description: 'Breathable & comfortable',
    price: 0,
    texture: 'fabric-cotton'
  },
  {
    id: 'linen',
    name: 'Linen',
    icon: '🌿',
    description: 'Natural & cool',
    price: 200,
    texture: 'fabric-linen'
  },
  {
    id: 'silk',
    name: 'Silk',
    icon: '✨',
    description: 'Luxurious & shiny',
    price: 500,
    texture: 'fabric-silk'
  },
  {
    id: 'rayon',
    name: 'Rayon',
    icon: '🌊',
    description: 'Soft & drapey',
    price: 150,
    texture: 'fabric-cotton'
  },
  {
    id: 'chanderi',
    name: 'Chanderi',
    icon: '👑',
    description: 'Royal & sheer',
    price: 400,
    texture: 'fabric-linen'
  },
  {
    id: 'Pure Georgette',
    name: 'Pure Georgette',
    icon: '✨',
    description: 'Elegant & flowing',
    price: 1200,
    texture: 'fabric-Georgette',
  },
   
]

// ============================================================
// COLORS
// ============================================================

const colors = [
  {
    id: 'pink',
    name: 'Pink',
    hex: '#f472b6',
    emoji: '🌸'
  },
  {
    id: 'black',
    name: 'Black',
    hex: '#1f2937',
    emoji: '🖤'
  },
  {
    id: 'white',
    name: 'White',
    hex: '#fafafa',
    emoji: '🤍'
  },
  {
    id: 'maroon',
    name: 'Maroon',
    hex: '#800000',
    emoji: '🍷'
  },
  {
    id: 'green',
    name: 'Green',
    hex: '#059669',
    emoji: '💚'
  },
  {
    id: 'blue',
    name: 'Blue',
    hex: '#2563eb',
    emoji: '💙'
  },
  {
    id: 'yellow',
    name: 'Yellow',
    hex: '#fbbf24',
    emoji: '💛'
  },
  {
    id: 'purple',
    name: 'Purple',
    hex: '#9333ea',
    emoji: '💜'
  },
  {
    id: 'orange',
    name: 'Orange',
    hex: '#ea5808',
    emoji: '🧡'
  },
  {
    id: 'peach',
    name: 'Peach',
    hex: '#fb923c',
    emoji: '🍑'
  },
  {
    id: 'teal',
    name: 'Teal',
    hex: '#0d9488',
    emoji: '🦚'
  },
  {
    id: 'gold',
    name: 'Gold',
    hex: '#f59e0b',
    emoji: '✨'
  }
]

// ============================================================
// POSITIONS
// ============================================================

const positions = [
  {
    id: 'neck',
    name: 'Neck',
    icon: '👗',
    coords: { x: 50, y: 15 }
  },
  {
    id: 'chest',
    name: 'Chest',
    icon: '💎',
    coords: { x: 50, y: 35 }
  },
  {
    id: 'sleeves',
    name: 'Sleeves',
    icon: '👚',
    coords: { x: 15, y: 40 }
  },
  {
    id: 'front',
    name: 'Front Center',
    icon: '🌟',
    coords: { x: 50, y: 55 }
  },
  {
    id: 'back',
    name: 'Back Center',
    icon: '💫',
    coords: { x: 50, y: 55 }
  },
  {
    id: 'bottom',
    name: 'Bottom Hem',
    icon: '✨',
    coords: { x: 50, y: 85 }
  }
]

// ============================================================
// SIZES
// ============================================================

const sizes = [
  'XS',
  'S',
  'M',
  'L',
  'XL',
  'XXL',
  '3XL'
]

// ============================================================
// EMPTY DESIGN
// ============================================================

const createEmptyDesign = () => ({
  step: 1,
  kurtaStyle: null,
  fabric: null,
  color: null,
  embroidery: null,
  position: null,
  customizations: {
    scale: 1,
    rotation: 0,
    x: 0,
    y: 0,
    embroideryColor: '#ec4899'
  },
  size: 'M',
  previewImage: null
})

// ============================================================
// HELPER FUNCTIONS
// ============================================================

const getKurtaStyleId = (value) => {
  if (!value) return null

  const found = defaultKurtaStyles.find(
    (style) =>
      style.id === value ||
      style.name === value
  )

  return found?.id || value
}

const getFabricId = (value) => {
  if (!value) return null

  const found = defaultFabrics.find(
    (fabric) =>
      fabric.id === value ||
      fabric.name === value
  )

  return found?.id || value
}

const getColorId = (value) => {
  if (!value) return null

  const found = colors.find(
    (color) =>
      color.id === value ||
      color.name === value
  )

  return found?.id || value
}

// ============================================================
// DESIGN PROVIDER
// ============================================================

export function DesignProvider({ children }) {
  const { user } = useAuth()

  const [
    currentDesign,
    setCurrentDesign
  ] = useState(createEmptyDesign())

  const [
    savedDesigns,
    setSavedDesigns
  ] = useState([])

  const [
    loadingSavedDesigns,
    setLoadingSavedDesigns
  ] = useState(false)

  // ==========================================================
  // DYNAMIC KURTA AND FABRIC PRICING
  // ==========================================================
  // Keep the existing catalog details as fallbacks so the
  // Design Studio remains usable if the API is unavailable.
  // Prices and fabric image URLs are loaded from the API.
  // ==========================================================

  const [kurtaStyles, setKurtaStyles] = useState(defaultKurtaStyles)
  const [fabrics, setFabrics] = useState(defaultFabrics)
  const [loadingPricing, setLoadingPricing] = useState(true)
  const [pricingError, setPricingError] = useState(null)

  const loadPricing = useCallback(async () => {
    try {
      setLoadingPricing(true)
      setPricingError(null)

      const response = await fetch(`${API_URL}/pricing`)
      const result = await response.json()

      if (!response.ok) {
        throw new Error(
          result?.error ||
          result?.message ||
          'Unable to load Design Studio pricing'
        )
      }

      const stylePrices = Array.isArray(result?.styles)
        ? result.styles
        : []

      const fabricPrices = Array.isArray(result?.fabrics)
        ? result.fabrics
        : []

      setKurtaStyles(
        defaultKurtaStyles.map((style) => {
          const databaseStyle = stylePrices.find(
            (item) => item.id === style.id
          )

          if (
            !databaseStyle ||
            databaseStyle.price === null ||
            databaseStyle.price === undefined ||
            !Number.isFinite(Number(databaseStyle.price))
          ) {
            return style
          }

          return {
            ...style,
            price: Number(databaseStyle.price)
          }
        })
      )

      // Load both fabric prices and image URLs.
      setFabrics(
        defaultFabrics.map((fabric) => {
          const databaseFabric = fabricPrices.find(
            (item) => item.id === fabric.id
          )

          // Keep the fallback catalog entry if no database
          // record exists for this fabric.
          if (!databaseFabric) {
            return fabric
          }

          const databasePrice = Number(databaseFabric.price)

          return {
            ...fabric,

            // Preserve the existing price if the database
            // price is missing or invalid.
            price:
              databaseFabric.price !== null &&
              databaseFabric.price !== undefined &&
              Number.isFinite(databasePrice)
                ? databasePrice
                : fabric.price,

            // This is the new field used by Design Studio
            // to display the image uploaded by the admin.
            image_url:
              databaseFabric.image_url ||
              fabric.image_url ||
              ''
          }
        })
      )
    } catch (error) {
      console.error('Error loading Design Studio pricing:', error)

      setPricingError(
        error?.message || 'Unable to load Design Studio pricing'
      )

      // Preserve the original catalog as a safe fallback.
      setKurtaStyles(defaultKurtaStyles)
      setFabrics(defaultFabrics)
    } finally {
      setLoadingPricing(false)
    }
  }, [])

  useEffect(() => {
    loadPricing()
  }, [loadPricing])

  // ==========================================================
  // REAL DATABASE EMBROIDERY DESIGNS
  // ==========================================================

  const [
    embroideryDesigns,
    setEmbroideryDesigns
  ] = useState([])

  const [
    loadingEmbroideryDesigns,
    setLoadingEmbroideryDesigns
  ] = useState(true)

  const [
    embroideryDesignsError,
    setEmbroideryDesignsError
  ] = useState(null)

  // ==========================================================
  // LOAD ACTIVE EMBROIDERY DESIGNS FROM BACKEND API
  // ==========================================================

  const loadEmbroideryDesigns =
    useCallback(async () => {
      try {
        setLoadingEmbroideryDesigns(true)
        setEmbroideryDesignsError(null)

        const response = await fetch(
          `${API_URL}/embroidery?status=active&limit=100`
        )

        const result =
          await response.json()

        if (!response.ok) {
          throw new Error(
            result?.error ||
            result?.message ||
            'Unable to load embroidery designs'
          )
        }

        const designs =
          Array.isArray(result?.designs)
            ? result.designs
            : []

        // Extra frontend safety:
        // Design Studio should only receive active designs.
        const activeDesigns =
          designs
            .filter(
              (design) =>
                design.status === 'active'
            )
            .map((design) => ({
              ...design,

              price:
                Number(
                  design.price
                ) || 0,

              positions:
                Array.isArray(
                  design.positions
                )
                  ? design.positions
                  : [],

              tags:
                Array.isArray(
                  design.tags
                )
                  ? design.tags
                  : []
            }))

        setEmbroideryDesigns(
          activeDesigns
        )
      } catch (error) {
        console.error(
          'Error loading embroidery designs:',
          error
        )

        setEmbroideryDesigns([])

        setEmbroideryDesignsError(
          error?.message ||
          'Unable to load embroidery designs'
        )
      } finally {
        setLoadingEmbroideryDesigns(false)
      }
    }, [])

  // ==========================================================
  // LOAD EMBROIDERY DESIGNS
  // ==========================================================

  useEffect(() => {
    loadEmbroideryDesigns()
  }, [loadEmbroideryDesigns])

  // ==========================================================
  // FIND EMBROIDERY ID
  // ==========================================================
  // user_designs currently stores embroidery_design as text.
  // New records store the database embroidery name.
  // This helper converts that name back to the database UUID.
  // ==========================================================

  const getEmbroideryId =
    useCallback(
      (value) => {
        if (!value) return null

        const normalizedValue =
          String(value)
            .trim()
            .toLowerCase()

        const found =
          embroideryDesigns.find(
            (embroidery) => {
              const id =
                String(
                  embroidery.id || ''
                ).toLowerCase()

              const name =
                String(
                  embroidery.name || ''
                )
                  .trim()
                  .toLowerCase()

              const tags =
                Array.isArray(
                  embroidery.tags
                )
                  ? embroidery.tags.map(
                      (tag) =>
                        String(tag)
                          .trim()
                          .toLowerCase()
                    )
                  : []

              return (
                id ===
                  normalizedValue ||
                name ===
                  normalizedValue ||
                tags.includes(
                  normalizedValue
                )
              )
            }
          )

        return found?.id || value
      },
      [embroideryDesigns]
    )

  // ==========================================================
  // NORMALIZE DATABASE DESIGN
  // ==========================================================

  const normalizeDesign =
    useCallback(
      (design) => {
        if (!design) {
          return design
        }

        return {
          ...design,

          kurtaStyle:
            getKurtaStyleId(
              design.kurta_style
            ),

          fabric:
            getFabricId(
              design.fabric
            ),

          color:
            getColorId(
              design.color
            ),

          embroidery:
            getEmbroideryId(
              design.embroidery_design
            ),

          position:
            design.embroidery_position,

          customizations:
            design.customizations || {
              scale: 1,
              rotation: 0,
              x: 0,
              y: 0,
              embroideryColor:
                design.embroidery_color ||
                '#ec4899'
            },

          size:
            design.size || 'M',

          previewImage:
            design.preview_image_url ||
            null,

          saved:
            design.is_saved === true
        }
      },
      [getEmbroideryId]
    )

  // ==========================================================
  // LOAD SAVED DESIGNS
  // ==========================================================

  const loadSavedDesigns =
    useCallback(
      async () => {
        if (!user?.id) {
          setSavedDesigns([])
          return
        }

        try {
          setLoadingSavedDesigns(true)

          const {
            data,
            error
          } = await supabase
            .from('user_designs')
            .select('*')
            .eq(
              'user_id',
              user.id
            )
            .eq(
              'is_saved',
              true
            )
            .order(
              'created_at',
              {
                ascending: false
              }
            )

          if (error) {
            console.error(
              'Error loading saved designs:',
              error
            )

            setSavedDesigns([])
            return
          }

          const normalizedDesigns =
            (data || []).map(
              normalizeDesign
            )

          setSavedDesigns(
            normalizedDesigns
          )
        } catch (error) {
          console.error(
            'Unexpected error loading saved designs:',
            error
          )

          setSavedDesigns([])
        } finally {
          setLoadingSavedDesigns(false)
        }
      },
      [
        user,
        normalizeDesign
      ]
    )

  // ==========================================================
  // LOAD SAVED DESIGNS WHEN USER / EMBROIDERY DATA CHANGES
  // ==========================================================

  useEffect(() => {
    loadSavedDesigns()
  }, [loadSavedDesigns])

  // ==========================================================
  // KEEP CURRENT SELECTION VALID
  // ==========================================================
  // If an admin archives/deletes a design and the catalogue
  // reloads, don't keep an invalid embroidery selection.
  // ==========================================================

  useEffect(() => {
    if (
      loadingEmbroideryDesigns ||
      !currentDesign.embroidery
    ) {
      return
    }

    const stillExists =
      embroideryDesigns.some(
        (design) =>
          design.id ===
          currentDesign.embroidery
      )

    if (!stillExists) {
      setCurrentDesign(
        (prev) => ({
          ...prev,
          embroidery: null,
          position: null
        })
      )
    }
  }, [
    embroideryDesigns,
    loadingEmbroideryDesigns,
    currentDesign.embroidery
  ])

  // ==========================================================
  // UPDATE STEP
  // ==========================================================

  const updateStep =
    useCallback(
      (step) => {
        setCurrentDesign(
          (prev) => ({
            ...prev,
            step
          })
        )
      },
      []
    )

  // ==========================================================
  // UPDATE FIELD
  // ==========================================================

  const updateField =
    useCallback(
      (field, value) => {
        setCurrentDesign(
          (prev) => ({
            ...prev,
            [field]: value
          })
        )
      },
      []
    )

  // ==========================================================
  // UPDATE CUSTOMIZATION
  // ==========================================================

  const updateCustomization =
    useCallback(
      (field, value) => {
        setCurrentDesign(
          (prev) => ({
            ...prev,

            customizations: {
              ...prev.customizations,
              [field]: value
            }
          })
        )
      },
      []
    )

  // ==========================================================
  // RESET DESIGN
  // ==========================================================

  const resetDesign =
    useCallback(() => {
      setCurrentDesign(
        createEmptyDesign()
      )
    }, [])

  // ==========================================================
  // CALCULATE PRICE
  // ==========================================================

  const calculatePrice =
    useCallback(() => {
      const style =
        kurtaStyles.find(
          (s) =>
            s.id ===
            currentDesign.kurtaStyle
        )

      const fabric =
        fabrics.find(
          (f) =>
            f.id ===
            currentDesign.fabric
        )

      const embroidery =
        embroideryDesigns.find(
          (e) =>
            e.id ===
            currentDesign.embroidery
        )

      const basePrice =
        style?.price || 0

      const fabricPrice =
        fabric?.price || 0

      const embroideryPrice =
        embroidery?.price || 0

      const customizationPrice =
        currentDesign.embroidery
          ? 100
          : 0

      return {
        basePrice,
        fabricPrice,
        embroideryPrice,
        customizationPrice,

        total:
          basePrice +
          fabricPrice +
          embroideryPrice +
          customizationPrice
      }
    }, [
      currentDesign,
      embroideryDesigns,
      kurtaStyles,
      fabrics
    ])

  // ==========================================================
  // SAVE DESIGN
  // ==========================================================

  const saveDesign =
    useCallback(
      async (
        name,
        previewImageUrl = null
      ) => {
        if (!user?.id) {
          throw new Error(
            'Please login first'
          )
        }

        const style =
          kurtaStyles.find(
            (s) =>
              s.id ===
              currentDesign.kurtaStyle
          )

        const fabric =
          fabrics.find(
            (f) =>
              f.id ===
              currentDesign.fabric
          )

        const embroidery =
          embroideryDesigns.find(
            (e) =>
              e.id ===
              currentDesign.embroidery
          )

        if (!style) {
          throw new Error(
            'Please select a kurta style'
          )
        }

        if (!fabric) {
          throw new Error(
            'Please select a fabric'
          )
        }

        if (!embroidery) {
          throw new Error(
            'Please select an embroidery design'
          )
        }

        if (
          !currentDesign.position
        ) {
          throw new Error(
            'Please select embroidery position'
          )
        }

        if (
          !embroidery.positions.includes(
            currentDesign.position
          )
        ) {
          throw new Error(
            'Selected position is not available for this embroidery design'
          )
        }

        const price =
          calculatePrice()

        const finalPreviewImageUrl =
          previewImageUrl ||
          currentDesign.previewImage ||
          null

        const designToSave = {
          user_id:
            user.id,

          name:
            name?.trim() ||
            'My Custom Design',

          kurta_style:
            style.name,

          fabric:
            fabric.name,

          color:
            currentDesign.color,

          // Keep the existing user_designs
          // column format: embroidery name.
          embroidery_design:
            embroidery.name,

          embroidery_position:
            currentDesign.position,

          embroidery_color:
            currentDesign
              .customizations
              ?.embroideryColor ||
            '#ec4899',

          customizations:
            currentDesign
              .customizations,

          size:
            currentDesign.size ||
            'M',

          base_price:
            style.price || 0,

          embroidery_price:
            embroidery.price || 0,

          customization_price:
            price.customizationPrice ||
            0,

          total_price:
            price.total || 0,

          preview_image_url:
            finalPreviewImageUrl,

          is_saved:
            true,

          is_favorite:
            false
        }

        console.log(
          'Saving design:',
          designToSave
        )

        const {
          data,
          error
        } = await supabase
          .from('user_designs')
          .insert(designToSave)
          .select('*')
          .single()

        if (error) {
          console.error(
            'SUPABASE SAVE ERROR:',
            error
          )

          throw new Error(
            error.message ||
            'Unable to save design'
          )
        }

        const normalizedDesign =
          normalizeDesign(data)

        setSavedDesigns(
          (prev) => [
            normalizedDesign,
            ...prev
          ]
        )

        console.log(
          'Design saved successfully:',
          data
        )

        return normalizedDesign
      },
      [
        user,
        currentDesign,
        kurtaStyles,
        fabrics,
        embroideryDesigns,
        calculatePrice,
        normalizeDesign
      ]
    )

  // ==========================================================
  // DELETE DESIGN
  // ==========================================================

  const deleteDesign =
    useCallback(
      async (id) => {
        if (!user?.id) {
          throw new Error(
            'Please login first'
          )
        }

        const { error } =
          await supabase
            .from('user_designs')
            .delete()
            .eq('id', id)
            .eq(
              'user_id',
              user.id
            )

        if (error) {
          console.error(
            'Error deleting design:',
            error
          )

          throw error
        }

        setSavedDesigns(
          (prev) =>
            prev.filter(
              (design) =>
                design.id !== id
            )
        )

        return true
      },
      [user]
    )

  // ==========================================================
  // DUPLICATE DESIGN
  // ==========================================================

  const duplicateDesign =
    useCallback(
      async (design) => {
        if (!user?.id) {
          throw new Error(
            'Please login first'
          )
        }

        if (!design?.id) {
          throw new Error(
            'Invalid design'
          )
        }

        const duplicate = {
          user_id:
            user.id,

          name:
            `${design.name || 'My Custom Design'} (Copy)`,

          kurta_style:
            kurtaStyles.find(
              (s) =>
                s.id ===
                design.kurtaStyle
            )?.name ||
            design.kurta_style ||
            design.kurtaStyle,

          fabric:
            fabrics.find(
              (f) =>
                f.id ===
                design.fabric
            )?.name ||
            design.fabric ||
            null,

          color:
            colors.find(
              (c) =>
                c.id ===
                design.color
            )?.id ||
            design.color ||
            null,

          embroidery_design:
            embroideryDesigns.find(
              (e) =>
                e.id ===
                design.embroidery
            )?.name ||
            design.embroidery_design ||
            design.embroidery,

          embroidery_position:
            design.position ||
            design.embroidery_position ||
            null,

          embroidery_color:
            design.customizations
              ?.embroideryColor ||
            design.embroidery_color ||
            '#ec4899',

          customizations:
            design.customizations ||
            {
              scale: 1,
              rotation: 0,
              x: 0,
              y: 0,
              embroideryColor:
                design
                  .embroidery_color ||
                '#ec4899'
            },

          size:
            design.size || 'M',

          base_price:
            design.base_price || 0,

          embroidery_price:
            design
              .embroidery_price ||
            0,

          customization_price:
            design
              .customization_price ||
            0,

          total_price:
            design.total_price || 0,

          preview_image_url:
            design
              .preview_image_url ||
            design.previewImage ||
            null,

          is_saved:
            true,

          is_favorite:
            design.is_favorite ||
            false
        }

        console.log(
          'Duplicating design:',
          duplicate
        )

        const {
          data,
          error
        } = await supabase
          .from('user_designs')
          .insert(duplicate)
          .select('*')
          .single()

        if (error) {
          console.error(
            'Error duplicating design:',
            error
          )

          throw error
        }

        const normalizedDesign =
          normalizeDesign(data)

        setSavedDesigns(
          (prev) => [
            normalizedDesign,
            ...prev
          ]
        )

        return normalizedDesign
      },
      [
        user,
        kurtaStyles,
        fabrics,
        embroideryDesigns,
        normalizeDesign
      ]
    )

  // ==========================================================
  // RENAME DESIGN
  // ==========================================================

  const renameDesign =
    useCallback(
      async (
        id,
        newName
      ) => {
        if (!user?.id) {
          throw new Error(
            'Please login first'
          )
        }

        const cleanName =
          newName?.trim()

        if (!cleanName) {
          throw new Error(
            'Please enter a design name'
          )
        }

        const {
          data,
          error
        } = await supabase
          .from('user_designs')
          .update({
            name: cleanName
          })
          .eq('id', id)
          .eq(
            'user_id',
            user.id
          )
          .select('*')
          .single()

        if (error) {
          console.error(
            'Error renaming design:',
            error
          )

          throw error
        }

        const normalizedDesign =
          normalizeDesign(data)

        setSavedDesigns(
          (prev) =>
            prev.map(
              (design) =>
                design.id === id
                  ? normalizedDesign
                  : design
            )
        )

        return normalizedDesign
      },
      [
        user,
        normalizeDesign
      ]
    )

  // ==========================================================
  // TOGGLE FAVORITE
  // ==========================================================

  const toggleFavorite =
    useCallback(
      async (design) => {
        if (!user?.id) {
          throw new Error(
            'Please login first'
          )
        }

        const newFavorite =
          !design.is_favorite

        const {
          data,
          error
        } = await supabase
          .from('user_designs')
          .update({
            is_favorite:
              newFavorite
          })
          .eq(
            'id',
            design.id
          )
          .eq(
            'user_id',
            user.id
          )
          .select('*')
          .single()

        if (error) {
          console.error(
            'Error updating favorite:',
            error
          )

          throw error
        }

        const normalizedDesign =
          normalizeDesign(data)

        setSavedDesigns(
          (prev) =>
            prev.map(
              (item) =>
                item.id ===
                design.id
                  ? normalizedDesign
                  : item
            )
        )

        return normalizedDesign
      },
      [
        user,
        normalizeDesign
      ]
    )

  // ==========================================================
  // PROVIDER
  // ==========================================================

  return (
    <DesignContext.Provider
      value={{
        currentDesign,

        savedDesigns,

        loadingSavedDesigns,

        kurtaStyles,

        fabrics,

        loadingPricing,

        pricingError,

        loadPricing,

        colors,

        // Real database embroidery designs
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

        saveDesign,

        loadSavedDesigns,

        deleteDesign,

        duplicateDesign,

        renameDesign,

        toggleFavorite
      }}
    >
      {children}
    </DesignContext.Provider>
  )
}

// ============================================================
// USE DESIGN
// ============================================================

export function useDesign() {
  const context =
    useContext(DesignContext)

  if (!context) {
    throw new Error(
      'useDesign must be used within DesignProvider'
    )
  }

  return context
}