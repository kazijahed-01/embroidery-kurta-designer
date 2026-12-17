import { useEffect, useState } from 'react'
import { motion } from 'framer-motion'
import { useAuth } from '../context/AuthContext'
import { supabase } from '../lib/supabase'
import {
  Moon,
  Sun,
  Bell,
  Shield,
  Globe,
  Palette,
  Trash2,
  Download,
  Key
} from 'lucide-react'
import toast from 'react-hot-toast'

const STORAGE_KEY = 'thread_and_bloom_preferences'

const defaultPreferences = {
  darkMode: false,
  accentColor: '#ec4899',
  language: 'en',
  currency: 'INR',
  dateFormat: 'DD/MM/YYYY',
  notifications: {
    email: true,
    push: true,
    orders: true,
    promotions: false,
    designUpdates: true,
    weeklyDigest: false
  },
  privacy: {
    profileVisibility: true,
    designSharing: false,
    analytics: true,
    marketing: false
  }
}

const languages = [
  { code: 'en', name: 'English', flag: '🇺🇸' },
  { code: 'hi', name: 'हिंदी (Hindi)', flag: '🇮🇳' },
  { code: 'gu', name: 'ગુજરાતી (Gujarati)', flag: '🇮🇳' },
  { code: 'mr', name: 'मराठी (Marathi)', flag: '🇮🇳' },
  { code: 'ta', name: 'தமிழ் (Tamil)', flag: '🇮🇳' },
  { code: 'te', name: 'తెలుగు (Telugu)', flag: '🇮🇳' },
  { code: 'bn', name: 'বাংলা (Bengali)', flag: '🇮🇳' }
]

function createDefaultPreferences() {
  return {
    ...defaultPreferences,
    notifications: {
      ...defaultPreferences.notifications
    },
    privacy: {
      ...defaultPreferences.privacy
    }
  }
}

function safelyParseJSON(value, fallback = null) {
  try {
    return JSON.parse(value)
  } catch {
    return fallback
  }
}

function Toggle({ enabled, onClick, label }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className={`relative w-12 h-7 rounded-full transition-colors duration-300 ${
        enabled ? 'bg-gradient-pink-dark' : 'bg-pink-200'
      }`}
      role="switch"
      aria-checked={enabled}
      aria-label={label || 'Toggle setting'}
    >
      <motion.div
        animate={{ x: enabled ? 24 : 3 }}
        transition={{
          type: 'spring',
          stiffness: 500,
          damping: 30
        }}
        className="absolute top-0.5 w-6 h-6 rounded-full bg-white shadow-lg"
      />
    </button>
  )
}

function PreferenceRow({
  title,
  description,
  icon: Icon,
  enabled,
  onClick
}) {
  return (
    <div className="flex items-center justify-between gap-4 p-4 bg-pink-50 rounded-xl">
      <div className="flex items-center gap-3">
        {Icon && (
          <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center">
            <Icon className="w-5 h-5 text-pink-500" />
          </div>
        )}

        <div>
          <p className="font-playfair font-medium text-pink-800">
            {title}
          </p>

          <p className="font-poppins text-sm text-pink-500">
            {description}
          </p>
        </div>
      </div>

      <Toggle
        enabled={enabled}
        onClick={onClick}
        label={`Toggle ${title}`}
      />
    </div>
  )
}

export function Settings() {
  const { user } = useAuth()

  const [preferences, setPreferences] = useState(
    createDefaultPreferences()
  )

  const [passwordData, setPasswordData] = useState({
    current: '',
    new: '',
    confirm: ''
  })

  const [showPassword, setShowPassword] = useState({
    current: false,
    new: false,
    confirm: false
  })

  const [changingPassword, setChangingPassword] = useState(false)

  /*
   * ---------------------------------------------------------
   * APPLY APPEARANCE
   * ---------------------------------------------------------
   */

  const applyAppearance = (darkMode, accentColor) => {
    if (typeof document === 'undefined') return

    document.documentElement.classList.toggle('dark', Boolean(darkMode))

    document.documentElement.style.setProperty(
      '--user-accent-color',
      accentColor || '#ec4899'
    )

    localStorage.setItem(
      'darkMode',
      JSON.stringify(Boolean(darkMode))
    )

    localStorage.setItem(
      'accentColor',
      accentColor || '#ec4899'
    )
  }

  /*
   * ---------------------------------------------------------
   * LOAD LOCAL PREFERENCES
   * ---------------------------------------------------------
   */

  const loadLocalPreferences = () => {
    const saved = safelyParseJSON(
      localStorage.getItem(STORAGE_KEY),
      null
    )

    const oldDarkMode = safelyParseJSON(
      localStorage.getItem('darkMode'),
      false
    )

    const oldAccentColor =
      localStorage.getItem('accentColor') || '#ec4899'

    const loaded = {
      ...createDefaultPreferences(),
      ...(saved || {}),
      darkMode:
        typeof saved?.darkMode === 'boolean'
          ? saved.darkMode
          : Boolean(oldDarkMode),
      accentColor:
        saved?.accentColor || oldAccentColor,
      notifications: {
        ...defaultPreferences.notifications,
        ...(saved?.notifications || {})
      },
      privacy: {
        ...defaultPreferences.privacy,
        ...(saved?.privacy || {})
      }
    }

    return loaded
  }

  /*
   * ---------------------------------------------------------
   * SAVE LOCAL PREFERENCES
   * ---------------------------------------------------------
   */

  const saveLocalPreferences = (nextPreferences) => {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify(nextPreferences)
    )

    applyAppearance(
      nextPreferences.darkMode,
      nextPreferences.accentColor
    )
  }

  /*
   * ---------------------------------------------------------
   * LOAD PREFERENCES
   * ---------------------------------------------------------
   */

  useEffect(() => {
    let cancelled = false

    const loadPreferences = async () => {
      const localPreferences = loadLocalPreferences()

      if (!cancelled) {
        setPreferences(localPreferences)

        applyAppearance(
          localPreferences.darkMode,
          localPreferences.accentColor
        )
      }

      if (!user?.id) {
        return
      }

      try {
        const { data, error } = await supabase
          .from('settings')
          .select('value')
          .eq('user_id', user.id)
          .eq('key', 'preferences')
          .maybeSingle()

        if (error) {
          console.warn(
            'Could not load settings from Supabase:',
            error.message
          )

          return
        }

        if (!data?.value) {
          return
        }

        const saved = data.value

        const loadedPreferences = {
          ...createDefaultPreferences(),
          ...saved,
          notifications: {
            ...defaultPreferences.notifications,
            ...(saved.notifications || {})
          },
          privacy: {
            ...defaultPreferences.privacy,
            ...(saved.privacy || {})
          }
        }

        if (!cancelled) {
          setPreferences(loadedPreferences)

          saveLocalPreferences(loadedPreferences)
        }
      } catch (error) {
        console.warn(
          'Settings loading failed:',
          error
        )
      }
    }

    loadPreferences()

    return () => {
      cancelled = true
    }
  }, [user?.id])

  /*
   * ---------------------------------------------------------
   * SAVE PREFERENCES
   * ---------------------------------------------------------
   */

  const savePreferences = async (nextPreferences) => {
    setPreferences(nextPreferences)

    // Always save locally first.
    // This makes the buttons work even if the Supabase
    // settings table/RLS is not configured yet.
    saveLocalPreferences(nextPreferences)

    if (!user?.id) {
      return true
    }

    try {
      const { error } = await supabase
        .from('settings')
        .upsert(
          {
            user_id: user.id,
            key: 'preferences',
            value: nextPreferences
          },
          {
            onConflict: 'user_id,key'
          }
        )

      if (error) {
        console.warn(
          'Could not save settings to Supabase:',
          error.message
        )

        // Local settings are already saved.
        return false
      }

      return true
    } catch (error) {
      console.warn(
        'Settings save failed:',
        error
      )

      return false
    }
  }

  /*
   * ---------------------------------------------------------
   * DARK MODE
   * ---------------------------------------------------------
   */

  const toggleDarkMode = async () => {
    const nextPreferences = {
      ...preferences,
      darkMode: !preferences.darkMode
    }

    await savePreferences(nextPreferences)

    toast.success(
      nextPreferences.darkMode
        ? 'Dark mode enabled ✨'
        : 'Light mode enabled ☀️',
      { emoji: true }
    )
  }

  /*
   * ---------------------------------------------------------
   * ACCENT COLOR
   * ---------------------------------------------------------
   */

  const changeAccentColor = async (accentColor) => {
    const nextPreferences = {
      ...preferences,
      accentColor
    }

    await savePreferences(nextPreferences)

    toast.success(
      'Accent color saved! 🎨',
      { emoji: true }
    )
  }

  /*
   * ---------------------------------------------------------
   * NOTIFICATIONS
   * ---------------------------------------------------------
   */

  const toggleNotification = async (key) => {
    const enabled = !Boolean(
      preferences.notifications?.[key]
    )

    const nextPreferences = {
      ...preferences,
      notifications: {
        ...preferences.notifications,
        [key]: enabled
      }
    }

    await savePreferences(nextPreferences)

    const readableName = key
      .replace(/([A-Z])/g, ' $1')
      .replace(/^./, (letter) => letter.toUpperCase())

    toast.success(
      `${readableName} ${
        enabled ? 'enabled' : 'disabled'
      } ✨`,
      { emoji: true }
    )
  }

  /*
   * ---------------------------------------------------------
   * PRIVACY
   * ---------------------------------------------------------
   */

  const togglePrivacy = async (key) => {
    const enabled = !Boolean(
      preferences.privacy?.[key]
    )

    const nextPreferences = {
      ...preferences,
      privacy: {
        ...preferences.privacy,
        [key]: enabled
      }
    }

    await savePreferences(nextPreferences)

    toast.success(
      'Privacy preference saved! 🔒',
      { emoji: true }
    )
  }

  /*
   * ---------------------------------------------------------
   * SIMPLE PREFERENCES
   * ---------------------------------------------------------
   */

  const updateSimplePreference = async (
    key,
    value
  ) => {
    const nextPreferences = {
      ...preferences,
      [key]: value
    }

    await savePreferences(nextPreferences)

    toast.success(
      'Preference saved! ✨',
      { emoji: true }
    )
  }

  /*
   * ---------------------------------------------------------
   * PASSWORD CHANGE
   * ---------------------------------------------------------
   */

  const handlePasswordChange = async (event) => {
    event.preventDefault()

    if (changingPassword) {
      return
    }

    if (!user?.email) {
      toast.error(
        'Your email address is not available 😢',
        { emoji: true }
      )

      return
    }

    if (!passwordData.current) {
      toast.error(
        'Enter your current password 🔒',
        { emoji: true }
      )

      return
    }

    if (!passwordData.new) {
      toast.error(
        'Enter your new password 🔒',
        { emoji: true }
      )

      return
    }

    if (passwordData.new.length < 6) {
      toast.error(
        'Password must be at least 6 characters 🔒',
        { emoji: true }
      )

      return
    }

    if (passwordData.new !== passwordData.confirm) {
      toast.error(
        'New passwords do not match 🔒',
        { emoji: true }
      )

      return
    }

    if (
      passwordData.current ===
      passwordData.new
    ) {
      toast.error(
        'New password must be different from your current password 🔒',
        { emoji: true }
      )

      return
    }

    setChangingPassword(true)

    try {
      /*
       * First verify the current password.
       */
      const {
        error: verificationError
      } = await supabase.auth.signInWithPassword({
        email: user.email,
        password: passwordData.current
      })

      if (verificationError) {
        toast.error(
          'Your current password is incorrect 🔒',
          { emoji: true }
        )

        return
      }

      /*
       * Now update the password.
       */
      const {
        error: updateError
      } = await supabase.auth.updateUser({
        password: passwordData.new
      })

      if (updateError) {
        console.error(
          'Password update error:',
          updateError
        )

        toast.error(
          updateError.message ||
            'Could not update password 😢',
          { emoji: true }
        )

        return
      }

      setPasswordData({
        current: '',
        new: '',
        confirm: ''
      })

      setShowPassword({
        current: false,
        new: false,
        confirm: false
      })

      toast.success(
        'Password updated successfully! 🔒',
        { emoji: true }
      )
    } catch (error) {
      console.error(
        'Password change failed:',
        error
      )

      toast.error(
        'Something went wrong while changing your password 😢',
        { emoji: true }
      )
    } finally {
      setChangingPassword(false)
    }
  }

  /*
   * ---------------------------------------------------------
   * EXPORT DATA
   * ---------------------------------------------------------
   */

  const handleExportData = async (format) => {
    if (!user?.id) {
      toast.error(
        'Please log in to export your data.',
        { emoji: true }
      )

      return
    }

    try {
      const [
        designsResult,
        ordersResult,
        addressesResult
      ] = await Promise.all([
        supabase
          .from('user_designs')
          .select('*')
          .eq('user_id', user.id),

        supabase
          .from('orders')
          .select('*, order_items(*)')
          .eq('user_id', user.id),

        supabase
          .from('addresses')
          .select('*')
          .eq('user_id', user.id)
      ])

      const error =
        designsResult.error ||
        ordersResult.error ||
        addressesResult.error

      if (error) {
        console.error(
          'Export data error:',
          error
        )

        toast.error(
          'Could not export your data 😢',
          { emoji: true }
        )

        return
      }

      const designs =
        designsResult.data || []

      const orders =
        ordersResult.data || []

      const addresses =
        addressesResult.data || []

      let content
      let type
      let filename

      if (format === 'json') {
        content = JSON.stringify(
          {
            exported_at:
              new Date().toISOString(),

            profile: {
              id: user.id,
              email: user.email
            },

            preferences,

            designs,

            orders,

            addresses
          },
          null,
          2
        )

        type = 'application/json'

        filename =
          'thread-and-bloom-data.json'
      } else {
        const escapeCsv = (value) =>
          `"${String(
            value ?? ''
          ).replace(/"/g, '""')}"`

        const rows = [
          [
            'Type',
            'Name / Order Number',
            'Details',
            'Date'
          ],

          ...designs.map((design) => [
            'Design',
            design.name || 'Custom Design',
            `${design.kurta_style || ''} - ${
              design.fabric || ''
            }`,
            design.created_at || ''
          ]),

          ...orders.map((order) => [
            'Order',
            order.order_number || order.id || '',
            `₹${order.total || 0} - ${
              order.status || ''
            }`,
            order.created_at || ''
          ]),

          ...addresses.map((address) => [
            'Address',
            address.label || '',
            `${address.city || ''}, ${
              address.state || ''
            } - ${address.pincode || ''}`,
            address.created_at || ''
          ])
        ]

        content = rows
          .map((row) =>
            row
              .map(escapeCsv)
              .join(',')
          )
          .join('\n')

        type = 'text/csv'

        filename =
          'thread-and-bloom-data.csv'
      }

      const file = new Blob(
        [content],
        { type }
      )

      const url =
        URL.createObjectURL(file)

      const link =
        document.createElement('a')

      link.href = url
      link.download = filename

      document.body.appendChild(link)

      link.click()

      document.body.removeChild(link)

      URL.revokeObjectURL(url)

      toast.success(
        'Your data download has started! 📥',
        { emoji: true }
      )
    } catch (error) {
      console.error(
        'Export failed:',
        error
      )

      toast.error(
        'Could not export your data 😢',
        { emoji: true }
      )
    }
  }

  /*
   * ---------------------------------------------------------
   * DELETE ACCOUNT
   * ---------------------------------------------------------
   */

  const handleDeleteAccount = () => {
    toast.error(
      'Account deletion needs a secure backend function. We will add it later.',
      { emoji: true }
    )
  }

  /*
   * ---------------------------------------------------------
   * DATA FOR UI
   * ---------------------------------------------------------
   */

  const notificationDetails = [
    [
      'email',
      'Email',
      'Receive email notifications'
    ],
    [
      'push',
      'Push',
      'Receive push notifications'
    ],
    [
      'orders',
      'Order Updates',
      'Updates about your orders'
    ],
    [
      'promotions',
      'Promotions',
      'Special offers and discounts'
    ],
    [
      'designUpdates',
      'Design Updates',
      'New embroidery designs'
    ],
    [
      'weeklyDigest',
      'Weekly Digest',
      'Weekly activity summary'
    ]
  ]

  const privacyDetails = [
    [
      'profileVisibility',
      'Profile Visibility',
      'Allow others to see your profile'
    ],
    [
      'designSharing',
      'Design Sharing',
      'Allow your designs to be featured'
    ],
    [
      'analytics',
      'Analytics',
      'Help improve the app with usage data'
    ],
    [
      'marketing',
      'Marketing Emails',
      'Receive promotional emails'
    ]
  ]

  /*
   * ---------------------------------------------------------
   * UI
   * ---------------------------------------------------------
   */

  return (
    <div className="max-w-7xl mx-auto">
      {/* Header */}

      <div className="mb-8">
        <h1 className="font-playfair text-3xl md:text-4xl font-bold text-pink-900 mb-2">
          Settings
        </h1>

        <p className="font-poppins text-pink-600">
          Customize your Thread & Bloom experience
        </p>
      </div>

      <div className="space-y-8">

        {/* =====================================================
            APPEARANCE
        ====================================================== */}

        <section className="bg-white rounded-2xl shadow-lg p-6 border border-pink-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-pink-100 flex items-center justify-center">
              <Palette className="w-6 h-6 text-pink-500" />
            </div>

            <div>
              <h2 className="font-playfair text-xl font-bold text-pink-900">
                Appearance
              </h2>

              <p className="font-poppins text-sm text-pink-500">
                Personalize how Thread & Bloom looks
              </p>
            </div>
          </div>

          <div className="space-y-4">

            {/* Dark Mode */}

            <div className="flex items-center justify-between gap-4 p-4 bg-pink-50 rounded-xl">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center">
                  {preferences.darkMode ? (
                    <Moon className="w-5 h-5 text-pink-500" />
                  ) : (
                    <Sun className="w-5 h-5 text-pink-500" />
                  )}
                </div>

                <div>
                  <p className="font-playfair font-medium text-pink-800">
                    Dark Mode
                  </p>

                  <p className="font-poppins text-sm text-pink-500">
                    Use a darker appearance
                  </p>
                </div>
              </div>

              <Toggle
                enabled={preferences.darkMode}
                onClick={toggleDarkMode}
                label="Toggle dark mode"
              />
            </div>

            {/* Accent Color */}

            <div className="p-4 bg-pink-50 rounded-xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center">
                  <Palette className="w-5 h-5 text-pink-500" />
                </div>

                <div>
                  <p className="font-playfair font-medium text-pink-800">
                    Accent Color
                  </p>

                  <p className="font-poppins text-sm text-pink-500">
                    Choose your favorite color
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-3">
                {[
                  '#ec4899',
                  '#f43f5e',
                  '#9333ea',
                  '#0d9488',
                  '#f59e0b'
                ].map((color) => (
                  <button
                    key={color}
                    type="button"
                    onClick={() =>
                      changeAccentColor(color)
                    }
                    aria-label={`Choose accent color ${color}`}
                    className="w-10 h-10 rounded-full border-4 border-white shadow-md transition-transform hover:scale-110"
                    style={{
                      backgroundColor: color,
                      outline:
                        preferences.accentColor === color
                          ? `3px solid ${color}`
                          : 'none',
                      outlineOffset: '2px'
                    }}
                  />
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* =====================================================
            NOTIFICATIONS
        ====================================================== */}

        <section className="bg-white rounded-2xl shadow-lg p-6 border border-pink-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-pink-100 flex items-center justify-center">
              <Bell className="w-6 h-6 text-pink-500" />
            </div>

            <div>
              <h2 className="font-playfair text-xl font-bold text-pink-900">
                Notifications
              </h2>

              <p className="font-poppins text-sm text-pink-500">
                Control which notifications you receive
              </p>
            </div>
          </div>

          <div className="space-y-3">
            {notificationDetails.map(
              ([key, title, description]) => (
                <PreferenceRow
                  key={key}
                  title={title}
                  description={description}
                  icon={Bell}
                  enabled={Boolean(
                    preferences.notifications?.[key]
                  )}
                  onClick={() =>
                    toggleNotification(key)
                  }
                />
              )
            )}
          </div>
        </section>

        {/* =====================================================
            PRIVACY & SECURITY
        ====================================================== */}

        <section className="bg-white rounded-2xl shadow-lg p-6 border border-pink-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-pink-100 flex items-center justify-center">
              <Shield className="w-6 h-6 text-pink-500" />
            </div>

            <div>
              <h2 className="font-playfair text-xl font-bold text-pink-900">
                Privacy & Security
              </h2>

              <p className="font-poppins text-sm text-pink-500">
                Manage your privacy and account security
              </p>
            </div>
          </div>

          <div className="space-y-6">

            {/* Change Password */}

            <div className="p-5 bg-pink-50 rounded-xl">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-10 h-10 rounded-lg bg-white flex items-center justify-center">
                  <Key className="w-5 h-5 text-pink-500" />
                </div>

                <div>
                  <h3 className="font-playfair font-medium text-pink-800">
                    Change Password
                  </h3>

                  <p className="font-poppins text-sm text-pink-500">
                    Update your account password
                  </p>
                </div>
              </div>

              <form
                onSubmit={handlePasswordChange}
                className="space-y-4"
              >
                {/* Current Password */}

                <div>
                  <label className="block font-poppins text-sm font-medium text-pink-700 mb-2">
                    Current Password
                  </label>

                  <div className="relative">
                    <input
                      type={
                        showPassword.current
                          ? 'text'
                          : 'password'
                      }
                      value={passwordData.current}
                      onChange={(event) =>
                        setPasswordData({
                          ...passwordData,
                          current:
                            event.target.value
                        })
                      }
                      className="w-full px-4 py-3 pr-20 rounded-xl border border-pink-200 focus:border-pink-500 focus:ring-2 focus:ring-pink-200 outline-none font-poppins"
                      placeholder="Enter current password"
                      autoComplete="current-password"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword({
                          ...showPassword,
                          current:
                            !showPassword.current
                        })
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-poppins text-pink-600 hover:text-pink-800"
                    >
                      {showPassword.current
                        ? 'Hide'
                        : 'Show'}
                    </button>
                  </div>
                </div>

                {/* New Password */}

                <div>
                  <label className="block font-poppins text-sm font-medium text-pink-700 mb-2">
                    New Password
                  </label>

                  <div className="relative">
                    <input
                      type={
                        showPassword.new
                          ? 'text'
                          : 'password'
                      }
                      value={passwordData.new}
                      onChange={(event) =>
                        setPasswordData({
                          ...passwordData,
                          new:
                            event.target.value
                        })
                      }
                      className="w-full px-4 py-3 pr-20 rounded-xl border border-pink-200 focus:border-pink-500 focus:ring-2 focus:ring-pink-200 outline-none font-poppins"
                      placeholder="Enter new password"
                      autoComplete="new-password"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword({
                          ...showPassword,
                          new:
                            !showPassword.new
                        })
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-poppins text-pink-600 hover:text-pink-800"
                    >
                      {showPassword.new
                        ? 'Hide'
                        : 'Show'}
                    </button>
                  </div>
                </div>

                {/* Confirm Password */}

                <div>
                  <label className="block font-poppins text-sm font-medium text-pink-700 mb-2">
                    Confirm New Password
                  </label>

                  <div className="relative">
                    <input
                      type={
                        showPassword.confirm
                          ? 'text'
                          : 'password'
                      }
                      value={
                        passwordData.confirm
                      }
                      onChange={(event) =>
                        setPasswordData({
                          ...passwordData,
                          confirm:
                            event.target.value
                        })
                      }
                      className="w-full px-4 py-3 pr-20 rounded-xl border border-pink-200 focus:border-pink-500 focus:ring-2 focus:ring-pink-200 outline-none font-poppins"
                      placeholder="Confirm new password"
                      autoComplete="new-password"
                    />

                    <button
                      type="button"
                      onClick={() =>
                        setShowPassword({
                          ...showPassword,
                          confirm:
                            !showPassword.confirm
                        })
                      }
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-poppins text-pink-600 hover:text-pink-800"
                    >
                      {showPassword.confirm
                        ? 'Hide'
                        : 'Show'}
                    </button>
                  </div>
                </div>

                <button
                  type="submit"
                  disabled={changingPassword}
                  className="px-6 py-3 rounded-xl bg-gradient-pink-dark text-white font-poppins font-medium shadow-md hover:shadow-lg transition-all disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {changingPassword
                    ? 'Updating...'
                    : 'Update Password'}
                </button>
              </form>
            </div>

            {/* Privacy Settings */}

            <div className="space-y-3">
              {privacyDetails.map(
                ([key, title, description]) => (
                  <PreferenceRow
                    key={key}
                    title={title}
                    description={description}
                    icon={Shield}
                    enabled={Boolean(
                      preferences.privacy?.[key]
                    )}
                    onClick={() =>
                      togglePrivacy(key)
                    }
                  />
                )
              )}
            </div>
          </div>
        </section>

        {/* =====================================================
            LANGUAGE & REGION
        ====================================================== */}

        <section className="bg-white rounded-2xl shadow-lg p-6 border border-pink-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-pink-100 flex items-center justify-center">
              <Globe className="w-6 h-6 text-pink-500" />
            </div>

            <div>
              <h2 className="font-playfair text-xl font-bold text-pink-900">
                Language & Region
              </h2>

              <p className="font-poppins text-sm text-pink-500">
                Choose your language and regional preferences
              </p>
            </div>
          </div>

          <div className="grid md:grid-cols-3 gap-4">

            {/* Language */}

            <div>
              <label className="block font-poppins text-sm font-medium text-pink-700 mb-2">
                Language
              </label>

              <select
                value={preferences.language}
                onChange={(event) =>
                  updateSimplePreference(
                    'language',
                    event.target.value
                  )
                }
                className="w-full px-4 py-3 rounded-xl border border-pink-200 focus:border-pink-500 focus:ring-2 focus:ring-pink-200 outline-none font-poppins bg-white"
              >
                {languages.map((language) => (
                  <option
                    key={language.code}
                    value={language.code}
                  >
                    {language.flag}{' '}
                    {language.name}
                  </option>
                ))}
              </select>
            </div>

            {/* Currency */}

            <div>
              <label className="block font-poppins text-sm font-medium text-pink-700 mb-2">
                Currency
              </label>

              <select
                value={preferences.currency}
                onChange={(event) =>
                  updateSimplePreference(
                    'currency',
                    event.target.value
                  )
                }
                className="w-full px-4 py-3 rounded-xl border border-pink-200 focus:border-pink-500 focus:ring-2 focus:ring-pink-200 outline-none font-poppins bg-white"
              >
                <option value="INR">
                  🇮🇳 INR - Indian Rupee
                </option>

                <option value="USD">
                  🇺🇸 USD - US Dollar
                </option>

                <option value="EUR">
                  🇪🇺 EUR - Euro
                </option>

                <option value="GBP">
                  🇬🇧 GBP - British Pound
                </option>
              </select>
            </div>

            {/* Date Format */}

            <div>
              <label className="block font-poppins text-sm font-medium text-pink-700 mb-2">
                Date Format
              </label>

              <select
                value={preferences.dateFormat}
                onChange={(event) =>
                  updateSimplePreference(
                    'dateFormat',
                    event.target.value
                  )
                }
                className="w-full px-4 py-3 rounded-xl border border-pink-200 focus:border-pink-500 focus:ring-2 focus:ring-pink-200 outline-none font-poppins bg-white"
              >
                <option value="DD/MM/YYYY">
                  DD/MM/YYYY
                </option>

                <option value="MM/DD/YYYY">
                  MM/DD/YYYY
                </option>

                <option value="YYYY-MM-DD">
                  YYYY-MM-DD
                </option>
              </select>
            </div>
          </div>
        </section>

        {/* =====================================================
            DATA & STORAGE
        ====================================================== */}

        <section className="bg-white rounded-2xl shadow-lg p-6 border border-pink-100">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 rounded-xl bg-pink-100 flex items-center justify-center">
              <Download className="w-6 h-6 text-pink-500" />
            </div>

            <div>
              <h2 className="font-playfair text-xl font-bold text-pink-900">
                Data & Storage
              </h2>

              <p className="font-poppins text-sm text-pink-500">
                Download or manage your account data
              </p>
            </div>
          </div>

          <div className="space-y-4">

            {/* JSON Export */}

            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-4 bg-pink-50 rounded-xl">
              <div>
                <p className="font-playfair font-medium text-pink-800">
                  Download your data
                </p>

                <p className="font-poppins text-sm text-pink-500">
                  Export your Thread & Bloom data
                  as JSON or CSV
                </p>
              </div>

              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={() =>
                    handleExportData('json')
                  }
                  className="flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-pink-200 text-pink-700 font-poppins font-medium hover:bg-pink-100 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  JSON
                </button>

                <button
                  type="button"
                  onClick={() =>
                    handleExportData('csv')
                  }
                  className="flex items-center gap-2 px-5 py-3 rounded-xl bg-white border border-pink-200 text-pink-700 font-poppins font-medium hover:bg-pink-100 transition-colors"
                >
                  <Download className="w-4 h-4" />
                  CSV
                </button>
              </div>
            </div>

            {/* Delete Account */}

            <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4 p-4 bg-red-50 rounded-xl border border-red-100">
              <div>
                <p className="font-playfair font-medium text-red-800">
                  Delete Account
                </p>

                <p className="font-poppins text-sm text-red-500">
                  Permanently delete your Thread &
                  Bloom account
                </p>
              </div>

              <button
                type="button"
                onClick={handleDeleteAccount}
                className="flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-red-500 text-white font-poppins font-medium hover:bg-red-600 transition-colors"
              >
                <Trash2 className="w-4 h-4" />
                Delete My Account
              </button>
            </div>
          </div>
        </section>
      </div>
    </div>
  )
}