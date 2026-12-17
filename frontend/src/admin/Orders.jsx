import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  Eye,
  Truck,
  CheckCircle,
  XCircle,
  Clock,
  Package,
  Download,
} from 'lucide-react'
import toast from 'react-hot-toast'

const statuses = [
  'all',
  'placed',
  'confirmed',
  'designing',
  'embroidery',
  'quality',
  'shipped',
  'delivered',
  'cancelled',
]

const statusLabels = {
  placed: 'Order Placed',
  confirmed: 'Confirmed',
  designing: 'Designing',
  embroidery: 'Embroidery',
  quality: 'Quality Check',
  shipped: 'Shipped',
  delivered: 'Delivered',
  cancelled: 'Cancelled',
}

const statusColors = {
  placed: 'bg-pink-100 text-pink-700',
  confirmed: 'bg-blue-100 text-blue-700',
  designing: 'bg-purple-100 text-purple-700',
  embroidery: 'bg-amber-100 text-amber-700',
  quality: 'bg-indigo-100 text-indigo-700',
  shipped: 'bg-green-100 text-green-700',
  delivered: 'bg-rose-100 text-rose-700',
  cancelled: 'bg-red-100 text-red-700',
}

const statusIcons = {
  placed: Clock,
  confirmed: CheckCircle,
  designing: Package,
  embroidery: Truck,
  quality: CheckCircle,
  shipped: Truck,
  delivered: CheckCircle,
  cancelled: XCircle,
}

const statusOrder = [
  'placed',
  'confirmed',
  'designing',
  'embroidery',
  'quality',
  'shipped',
  'delivered',
]

function formatAddress(address) {
  if (!address) return 'No delivery address provided'

  if (typeof address === 'string') {
    try {
      const parsed = JSON.parse(address)

      if (typeof parsed === 'object' && parsed !== null) {
        return Object.values(parsed)
          .filter(Boolean)
          .join(', ')
      }
    } catch {
      return address
    }

    return address
  }

  if (typeof address === 'object') {
    return Object.values(address)
      .filter(Boolean)
      .join(', ')
  }

  return String(address)
}

function getPhoneFromShippingAddress(address) {
  if (!address) return ''

  let parsedAddress = address

  if (typeof address === 'string') {
    try {
      parsedAddress = JSON.parse(address)
    } catch {
      return ''
    }
  }

  if (
    typeof parsedAddress === 'object' &&
    parsedAddress !== null
  ) {
    return (
      parsedAddress.phone ||
      parsedAddress.phone_number ||
      parsedAddress.mobile ||
      parsedAddress.mobile_number ||
      ''
    )
  }

  return ''
}

function formatDate(date) {
  if (!date) return '—'

  const parsed = new Date(date)

  if (Number.isNaN(parsed.getTime())) return '—'

  return parsed.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function mapOrder(order, profile) {
  const rawStatus = String(order.status || 'placed').toLowerCase()

  const status = statusLabels[rawStatus]
    ? rawStatus
    : 'placed'

  const orderItems = Array.isArray(order.order_items)
    ? order.order_items
    : []

  const profilePhone =
    profile?.phone ||
    ''

  const shippingPhone =
    getPhoneFromShippingAddress(
      order.shipping_address
    )

  return {
    id: order.id,

    displayId:
      order.order_number ||
      String(order.id).slice(0, 8),

    userId: order.user_id,

    customer:
      profile?.name ||
      'Customer',

    email:
      profile?.email ||
      '—',

    phone:
      profilePhone ||
      shippingPhone ||
      '—',

    items: orderItems.length > 0
      ? orderItems.length
      : Number(order.items_count || 0),

    orderItems,

    subtotal: Number(order.subtotal || 0),
    shipping: Number(order.shipping || 0),
    discount: Number(order.discount || 0),
    total: Number(order.total || 0),

    status,

    payment:
      order.payment_method ||
      '—',

    paymentStatus:
      order.payment_status ||
      '—',

    address: formatAddress(
      order.shipping_address
    ),

    date: order.created_at,

    tracking:
      order.tracking_number ||
      null,

    timeline:
      status === 'cancelled'
        ? ['placed', 'cancelled']
        : statusOrder.slice(
            0,
            Math.max(
              statusOrder.indexOf(status) + 1,
              1
            )
          ),
  }
}

function getOrderItemDetails(item) {
  const product = item?.products
  const design = item?.user_designs

  const isCustomDesign = Boolean(
    item?.design_id || design
  )

  if (isCustomDesign) {
    return {
      type: 'custom',

      name:
        design?.name ||
        'Custom Kurta Design',

      style:
        design?.kurta_style ||
        'Custom Design',

      fabric:
        design?.fabric ||
        'Not specified',

      color:
        design?.color ||
        'Not specified',

      size:
        item?.size ||
        design?.size ||
        'Not specified',

      embroidery:
        design?.embroidery_design ||
        'Not specified',

      embroideryPosition:
        design?.embroidery_position ||
        'Not specified',

      embroideryColor:
        design?.embroidery_color ||
        null,

      image:
        design?.preview_image_url ||
        null,

      quantity:
        Number(item?.quantity || 0),

      unitPrice:
        Number(item?.unit_price || 0),

      totalPrice:
        Number(
          item?.total_price ||
          Number(item?.unit_price || 0) *
            Number(item?.quantity || 0)
        ),

      customizations:
        design?.customizations ||
        item?.customizations ||
        null,
    }
  }

  const productImages = Array.isArray(
    product?.images
  )
    ? product.images
    : []

  const productColors = Array.isArray(
    product?.colors
  )
    ? product.colors
    : []

  return {
    type: 'product',

    name:
      product?.name ||
      'Ready-to-Wear Product',

    style:
      product?.style ||
      'Ready to Wear',

    fabric:
      product?.fabric ||
      'Not specified',

    color:
      productColors[0] ||
      'Not specified',

    size:
      item?.size ||
      'Not specified',

    embroidery: null,

    embroideryPosition: null,

    embroideryColor: null,

    image:
      productImages[0] ||
      null,

    quantity:
      Number(item?.quantity || 0),

    unitPrice:
      Number(item?.unit_price || 0),

    totalPrice:
      Number(
        item?.total_price ||
        Number(item?.unit_price || 0) *
          Number(item?.quantity || 0)
      ),

    customizations:
      item?.customizations ||
      null,
  }
}

function formatCustomizationValue(value) {
  if (
    value === null ||
    value === undefined ||
    value === ''
  ) {
    return null
  }

  if (
    typeof value === 'string' ||
    typeof value === 'number' ||
    typeof value === 'boolean'
  ) {
    return String(value)
  }

  try {
    return JSON.stringify(
      value,
      null,
      2
    )
  } catch {
    return String(value)
  }
}

export function AdminOrders() {
  const [orders, setOrders] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] =
    useState('all')
  const [dateRange, setDateRange] =
    useState('7d')
  const [selectedOrder, setSelectedOrder] =
    useState(null)
  const [updatingOrder, setUpdatingOrder] =
    useState(null)

  useEffect(() => {
    let active = true

    async function loadOrders() {
      setLoading(true)
      setError('')

      try {
        const {
          data: orderData,
          error: orderError,
        } = await supabase
          .from('orders')
          .select(`
            *,
            order_items (
              id,
              product_id,
              design_id,
              quantity,
              size,
              unit_price,
              total_price,
              customizations,
              created_at,
              products (
                id,
                name,
                description,
                style,
                fabric,
                colors,
                images,
                base_price,
                embroidery_price,
                customization_price
              ),
              user_designs (
                id,
                name,
                kurta_style,
                fabric,
                color,
                embroidery_design,
                embroidery_position,
                embroidery_color,
                customizations,
                size,
                base_price,
                embroidery_price,
                customization_price,
                total_price,
                preview_image_url
              )
            )
          `)
          .order('created_at', {
            ascending: false,
          })

        if (orderError) {
          throw orderError
        }

        const userIds = [
          ...new Set(
            (orderData || [])
              .map(
                (order) => order.user_id
              )
              .filter(Boolean)
          ),
        ]

        let profilesById = {}

        if (userIds.length > 0) {
          const {
            data: profiles,
            error: profileError,
          } = await supabase
            .from('profiles')
            .select(
              'id, name, email, phone'
            )
            .in('id', userIds)

          if (profileError) {
            throw profileError
          }

          profilesById =
            Object.fromEntries(
              (profiles || []).map(
                (profile) => [
                  profile.id,
                  profile,
                ]
              )
            )
        }

        const mappedOrders =
          (orderData || []).map(
            (order) =>
              mapOrder(
                order,
                profilesById[
                  order.user_id
                ]
              )
          )

        if (active) {
          setOrders(mappedOrders)
        }
      } catch (err) {
        console.error(
          'Error loading admin orders:',
          err
        )

        if (active) {
          setError(
            err.message ||
              'Could not load orders. Check your Supabase permissions.'
          )
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadOrders()

    return () => {
      active = false
    }
  }, [])

  const filteredOrders =
    orders.filter((order) => {
      const query =
        searchQuery.toLowerCase()

      const matchesSearch =
        String(order.displayId)
          .toLowerCase()
          .includes(query) ||
        String(order.id)
          .toLowerCase()
          .includes(query) ||
        order.customer
          .toLowerCase()
          .includes(query) ||
        order.email
          .toLowerCase()
          .includes(query) ||
        order.phone
          .toLowerCase()
          .includes(query)

      const matchesStatus =
        statusFilter === 'all' ||
        order.status === statusFilter

      let matchesDate = true

      if (
        dateRange !== 'all' &&
        order.date
      ) {
        const days =
          Number.parseInt(
            dateRange,
            10
          )

        const cutoff = new Date()

        cutoff.setDate(
          cutoff.getDate() - days
        )

        matchesDate =
          new Date(order.date) >=
          cutoff
      }

      return (
        matchesSearch &&
        matchesStatus &&
        matchesDate
      )
    })

  async function handleStatusChange(
    orderId,
    newStatus
  ) {
    const previousOrders = orders
    const previousSelectedOrder =
      selectedOrder

    setUpdatingOrder(orderId)

    const updatedOrders =
      orders.map((order) =>
        order.id === orderId
          ? {
              ...order,
              status: newStatus,
              timeline:
                newStatus === 'cancelled'
                  ? [
                      'placed',
                      'cancelled',
                    ]
                  : statusOrder.slice(
                      0,
                      Math.max(
                        statusOrder.indexOf(
                          newStatus
                        ) + 1,
                        1
                      )
                    ),
            }
          : order
      )

    setOrders(updatedOrders)

    if (
      selectedOrder?.id ===
      orderId
    ) {
      setSelectedOrder(
        updatedOrders.find(
          (order) =>
            order.id === orderId
        )
      )
    }

    try {
      const {
        error: updateError,
      } = await supabase
        .from('orders')
        .update({
          status: newStatus,
        })
        .eq('id', orderId)

      if (updateError) {
        throw updateError
      }

      toast.success(
        `Order status updated to ${
          statusLabels[newStatus] ||
          newStatus
        }!`
      )
    } catch (err) {
      console.error(
        'Error updating order status:',
        err
      )

      setOrders(previousOrders)
      setSelectedOrder(
        previousSelectedOrder
      )

      toast.error(
        err.message ||
          'Could not update the order status.'
      )
    } finally {
      setUpdatingOrder(null)
    }
  }

  function exportOrders() {
    if (!filteredOrders.length) {
      toast.error(
        'There are no orders to export.'
      )
      return
    }

    const headers = [
      'Order ID',
      'Customer',
      'Email',
      'Phone',
      'Items',
      'Subtotal',
      'Shipping',
      'Discount',
      'Total',
      'Payment Method',
      'Payment Status',
      'Order Status',
      'Address',
      'Date',
    ]

    const escapeCsv = (value) =>
      `"${String(
        value ?? ''
      ).replace(/"/g, '""')}"`

    const rows =
      filteredOrders.map(
        (order) => [
          order.displayId,
          order.customer,
          order.email,
          order.phone,
          order.items,
          order.subtotal,
          order.shipping,
          order.discount,
          order.total,
          order.payment,
          order.paymentStatus,
          order.status,
          order.address,
          formatDate(order.date),
        ]
      )

    const csv = [
      headers,
      ...rows,
    ]
      .map((row) =>
        row
          .map(escapeCsv)
          .join(',')
      )
      .join('\r\n')

    const blob = new Blob(
      ['\uFEFF' + csv],
      {
        type:
          'text/csv;charset=utf-8;',
      }
    )

    const url =
      URL.createObjectURL(blob)

    const link =
      document.createElement('a')

    link.href = url
    link.download =
      'thread-and-bloom-orders.csv'

    document.body.appendChild(link)

    link.click()

    link.remove()

    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{
          opacity: 0,
          y: 20,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          duration: 0.5,
        }}
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <h1 className="font-playfair text-3xl md:text-4xl font-bold bg-gradient-pink-dark bg-clip-text text-transparent">
            Orders Management 📦
          </h1>

          <p className="font-poppins text-pink-500 mt-1">
            Track and manage customer
            orders ✨
          </p>
        </div>

        <button
          type="button"
          onClick={exportOrders}
          className="btn-secondary flex items-center gap-2"
        >
          <Download className="w-4 h-4" />
          Export
        </button>
      </motion.div>

      {/* Filters */}
      <motion.div
        initial={{
          opacity: 0,
          y: 20,
        }}
        animate={{
          opacity: 1,
          y: 0,
        }}
        transition={{
          delay: 0.1,
          duration: 0.5,
        }}
        className="card-elevated p-4"
      >
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-pink-400" />

            <input
              type="text"
              value={searchQuery}
              onChange={(e) =>
                setSearchQuery(
                  e.target.value
                )
              }
              placeholder="Search orders, customers..."
              className="input-field pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <select
              value={statusFilter}
              onChange={(e) =>
                setStatusFilter(
                  e.target.value
                )
              }
              className="input-field max-w-[180px]"
            >
              {statuses.map(
                (status) => (
                  <option
                    key={status}
                    value={status}
                  >
                    {status === 'all'
                      ? 'All Status'
                      : statusLabels[
                          status
                        ]}
                  </option>
                )
              )}
            </select>

            <select
              value={dateRange}
              onChange={(e) =>
                setDateRange(
                  e.target.value
                )
              }
              className="input-field max-w-[150px]"
            >
              <option value="7d">
                Last 7 Days
              </option>

              <option value="30d">
                Last 30 Days
              </option>

              <option value="90d">
                Last 90 Days
              </option>

              <option value="all">
                All Time
              </option>
            </select>
          </div>
        </div>
      </motion.div>

      {/* Loading */}
      {loading && (
        <div className="card-elevated p-12 text-center">
          <Package className="w-10 h-10 text-pink-400 mx-auto mb-3 animate-pulse" />

          <p className="font-poppins text-pink-500">
            Loading real orders from
            Supabase...
          </p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="card-elevated p-6">
          <p className="font-poppins text-red-600">
            Could not load orders:{' '}
            {error}
          </p>

          <p className="font-poppins text-sm text-gray-500 mt-2">
            Check your Supabase
            connection and Row Level
            Security policies. Admin
            users need permission to
            read orders, order items,
            products, designs and
            profiles.
          </p>

          <button
            type="button"
            onClick={() =>
              window.location.reload()
            }
            className="btn-secondary mt-4"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Orders table */}
      {!loading && !error && (
        <motion.div
          initial={{
            opacity: 0,
            y: 20,
          }}
          animate={{
            opacity: 1,
            y: 0,
          }}
          transition={{
            delay: 0.2,
            duration: 0.5,
          }}
          className="card-elevated overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Order ID</th>
                  <th>Customer</th>
                  <th>Items</th>
                  <th>Total</th>
                  <th>Payment</th>
                  <th>Status</th>
                  <th>Date</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {filteredOrders.map(
                  (order, index) => (
                    <motion.tr
                      key={order.id}
                      initial={{
                        opacity: 0,
                        x: -20,
                      }}
                      animate={{
                        opacity: 1,
                        x: 0,
                      }}
                      transition={{
                        delay:
                          index * 0.03,
                        duration: 0.3,
                      }}
                    >
                      <td className="font-mono font-medium text-pink-700">
                        {order.displayId}
                      </td>

                      <td>
                        <p className="font-poppins font-medium text-pink-800">
                          {order.customer}
                        </p>

                        <p className="font-poppins text-sm text-pink-500">
                          {order.email}
                        </p>

                        <p className="font-poppins text-sm text-pink-500">
                          {order.phone}
                        </p>
                      </td>

                      <td className="font-poppins text-gray-600">
                        {order.items > 0
                          ? order.items
                          : '—'}

                        {order.items ===
                        1
                          ? ' item'
                          : order.items >
                            1
                          ? ' items'
                          : ''}
                      </td>

                      <td className="font-playfair font-bold text-pink-700">
                        ₹
                        {order.total.toLocaleString(
                          'en-IN'
                        )}
                      </td>

                      <td>
                        <span className="px-2 py-1 bg-pink-50 text-pink-700 rounded-full text-xs font-poppins">
                          {order.payment}
                        </span>
                      </td>

                      <td>
                        <select
                          value={
                            order.status
                          }
                          onChange={(e) =>
                            handleStatusChange(
                              order.id,
                              e.target
                                .value
                            )
                          }
                          disabled={
                            updatingOrder ===
                            order.id
                          }
                          className={`px-3 py-1 rounded-full text-xs font-poppins font-medium ${
                            statusColors[
                              order.status
                            ] ||
                            'bg-gray-100 text-gray-700'
                          } cursor-pointer`}
                        >
                          {Object.entries(
                            statusLabels
                          ).map(
                            ([
                              key,
                              label,
                            ]) => (
                              <option
                                key={key}
                                value={
                                  key
                                }
                              >
                                {label}
                              </option>
                            )
                          )}
                        </select>
                      </td>

                      <td className="font-poppins text-sm text-pink-500">
                        {formatDate(
                          order.date
                        )}
                      </td>

                      <td>
                        <button
                          type="button"
                          onClick={() =>
                            setSelectedOrder(
                              order
                            )
                          }
                          className="p-2 rounded-lg text-pink-500 hover:bg-pink-100"
                          aria-label="View order details"
                        >
                          <Eye className="w-4 h-4" />
                        </button>
                      </td>
                    </motion.tr>
                  )
                )}
              </tbody>
            </table>
          </div>

          {filteredOrders.length ===
            0 && (
            <div className="p-12 text-center">
              <Search className="w-12 h-12 text-pink-300 mx-auto mb-3" />

              <p className="font-poppins text-pink-500">
                {orders.length === 0
                  ? 'No orders exist in your database yet.'
                  : 'No orders match your search or filters.'}
              </p>
            </div>
          )}
        </motion.div>
      )}

      {/* Order details modal */}
      <AnimatePresence>
        {selectedOrder && (
          <motion.div
            initial={{
              opacity: 0,
            }}
            animate={{
              opacity: 1,
            }}
            exit={{
              opacity: 0,
            }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() =>
              setSelectedOrder(null)
            }
          >
            <motion.div
              initial={{
                scale: 0.9,
                opacity: 0,
              }}
              animate={{
                scale: 1,
                opacity: 1,
              }}
              exit={{
                scale: 0.9,
                opacity: 0,
              }}
              className="relative w-full max-w-5xl max-h-[90vh] overflow-y-auto bg-white rounded-3xl"
              onClick={(e) =>
                e.stopPropagation()
              }
            >
              {/* Modal Header */}
              <div className="p-6 border-b border-pink-100 flex items-center justify-between">
                <div>
                  <h2 className="font-playfair text-xl md:text-2xl font-bold text-pink-800">
                    Order Details -{' '}
                    {
                      selectedOrder.displayId
                    }
                  </h2>

                  <p className="font-poppins text-sm text-pink-500 mt-1">
                    {
                      selectedOrder.items
                    }{' '}
                    item(s) •{' '}
                    {formatDate(
                      selectedOrder.date
                    )}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() =>
                    setSelectedOrder(
                      null
                    )
                  }
                  className="p-2 rounded-xl text-pink-500 hover:bg-pink-100"
                  aria-label="Close order details"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Order summary */}
                <div className="grid md:grid-cols-3 gap-4">
                  <div className="p-4 bg-pink-50 rounded-xl">
                    <p className="font-poppins text-sm text-pink-500">
                      Order Status
                    </p>

                    <select
                      value={
                        selectedOrder.status
                      }
                      disabled={
                        updatingOrder ===
                        selectedOrder.id
                      }
                      onChange={(e) =>
                        handleStatusChange(
                          selectedOrder.id,
                          e.target.value
                        )
                      }
                      className={`px-3 py-2 rounded-lg font-poppins font-medium w-full mt-1 ${
                        statusColors[
                          selectedOrder
                            .status
                        ] ||
                        'bg-gray-100 text-gray-700'
                      }`}
                    >
                      {Object.entries(
                        statusLabels
                      ).map(
                        ([
                          key,
                          label,
                        ]) => (
                          <option
                            key={key}
                            value={key}
                          >
                            {label}
                          </option>
                        )
                      )}
                    </select>
                  </div>

                  <div className="p-4 bg-pink-50 rounded-xl">
                    <p className="font-poppins text-sm text-pink-500">
                      Payment Method
                    </p>

                    <p className="font-playfair font-bold text-pink-800 mt-1">
                      {
                        selectedOrder.payment
                      }
                    </p>

                    <p className="font-poppins text-sm text-pink-500 mt-1">
                      Payment status:{' '}
                      {
                        selectedOrder.paymentStatus
                      }
                    </p>
                  </div>

                  <div className="p-4 bg-pink-50 rounded-xl">
                    <p className="font-poppins text-sm text-pink-500">
                      Order Date
                    </p>

                    <p className="font-playfair font-bold text-pink-800 mt-1">
                      {formatDate(
                        selectedOrder.date
                      )}
                    </p>
                  </div>
                </div>

                {/* Customer information */}
                <div className="border-t border-pink-100 pt-6">
                  <h3 className="font-playfair text-lg font-bold text-pink-800 mb-4">
                    Customer Information
                  </h3>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 bg-pink-50 rounded-xl">
                      <p className="font-poppins text-sm text-pink-500">
                        Name
                      </p>

                      <p className="font-playfair font-medium text-pink-800 mt-1">
                        {
                          selectedOrder.customer
                        }
                      </p>
                    </div>

                    <div className="p-4 bg-pink-50 rounded-xl">
                      <p className="font-poppins text-sm text-pink-500">
                        Email
                      </p>

                      <p className="font-playfair font-medium text-pink-800 mt-1 break-words">
                        {
                          selectedOrder.email
                        }
                      </p>
                    </div>

                    <div className="p-4 bg-pink-50 rounded-xl">
                      <p className="font-poppins text-sm text-pink-500">
                        Phone
                      </p>

                      <p className="font-playfair font-medium text-pink-800 mt-1">
                        {
                          selectedOrder.phone
                        }
                      </p>
                    </div>

                    <div className="p-4 bg-pink-50 rounded-xl md:col-span-2">
                      <p className="font-poppins text-sm text-pink-500">
                        Delivery Address
                      </p>

                      <p className="font-playfair font-medium text-pink-800 mt-1">
                        {
                          selectedOrder.address
                        }
                      </p>
                    </div>
                  </div>
                </div>

                {/* ORDERED ITEMS */}
                <div className="border-t border-pink-100 pt-6">
                  <div className="flex items-center justify-between mb-4">
                    <div>
                      <h3 className="font-playfair text-lg font-bold text-pink-800">
                        Ordered Items
                      </h3>

                      <p className="font-poppins text-sm text-pink-500 mt-1">
                        Product and customization
                        details for preparing
                        this order.
                      </p>
                    </div>

                    <span className="px-3 py-1 rounded-full bg-pink-100 text-pink-700 text-sm font-poppins font-medium">
                      {
                        selectedOrder.orderItems
                          ?.length || 0
                      }{' '}
                      item(s)
                    </span>
                  </div>

                  <div className="space-y-5">
                    {(
                      selectedOrder.orderItems ||
                      []
                    ).map((item) => {
                      const details =
                        getOrderItemDetails(
                          item
                        )

                      const customizationText =
                        formatCustomizationValue(
                          details.customizations
                        )

                      return (
                        <div
                          key={item.id}
                          className="border border-pink-100 rounded-2xl p-4 md:p-5 bg-pink-50/40"
                        >
                          <div className="flex flex-col md:flex-row gap-5">
                            {/* Product / design image */}
                            <div className="w-full md:w-36 h-48 md:h-44 shrink-0 rounded-2xl bg-white overflow-hidden border border-pink-100 flex items-center justify-center">
                              {details.image ? (
                                <img
                                  src={
                                    details.image
                                  }
                                  alt={
                                    details.name
                                  }
                                  className="w-full h-full object-cover"
                                />
                              ) : (
                                <div className="text-center">
                                  <div className="text-5xl">
                                    👗
                                  </div>

                                  <p className="text-xs text-pink-400 mt-2 px-2">
                                    No image
                                    available
                                  </p>
                                </div>
                              )}
                            </div>

                            {/* Item information */}
                            <div className="flex-1 min-w-0">
                              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-3">
                                <div>
                                  <div className="flex flex-wrap items-center gap-2">
                                    <h4 className="font-playfair text-xl font-bold text-pink-800">
                                      {
                                        details.name
                                      }
                                    </h4>

                                    <span
                                      className={`px-2 py-1 rounded-full text-xs font-poppins font-medium ${
                                        details.type ===
                                        'custom'
                                          ? 'bg-purple-100 text-purple-700'
                                          : 'bg-blue-100 text-blue-700'
                                      }`}
                                    >
                                      {details.type ===
                                      'custom'
                                        ? '✨ Custom Design'
                                        : '👗 Ready to Wear'}
                                    </span>
                                  </div>

                                  <p className="font-poppins text-sm text-pink-500 mt-1">
                                    {
                                      details.style
                                    }
                                  </p>
                                </div>

                                <div className="text-left sm:text-right shrink-0">
                                  <p className="font-poppins text-xs text-pink-400">
                                    Quantity
                                  </p>

                                  <p className="font-playfair text-xl font-bold text-pink-800">
                                    {
                                      details.quantity
                                    }
                                  </p>
                                </div>
                              </div>

                              {/* Specifications */}
                              <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mt-5">
                                <div className="bg-white rounded-xl p-3 border border-pink-50">
                                  <p className="font-poppins text-xs text-pink-400">
                                    Size
                                  </p>

                                  <p className="font-poppins font-semibold text-pink-800 mt-1">
                                    {
                                      details.size
                                    }
                                  </p>
                                </div>

                                <div className="bg-white rounded-xl p-3 border border-pink-50">
                                  <p className="font-poppins text-xs text-pink-400">
                                    Color
                                  </p>

                                  <div className="flex items-center gap-2 mt-1">
                                    {details.color &&
                                      details.color.startsWith(
                                        '#'
                                      ) && (
                                        <span
                                          className="w-4 h-4 rounded-full border border-pink-200 shrink-0"
                                          style={{
                                            backgroundColor:
                                              details.color,
                                          }}
                                        />
                                      )}

                                    <p className="font-poppins font-semibold text-pink-800 break-words">
                                      {
                                        details.color
                                      }
                                    </p>
                                  </div>
                                </div>

                                <div className="bg-white rounded-xl p-3 border border-pink-50">
                                  <p className="font-poppins text-xs text-pink-400">
                                    Fabric
                                  </p>

                                  <p className="font-poppins font-semibold text-pink-800 mt-1">
                                    {
                                      details.fabric
                                    }
                                  </p>
                                </div>

                                <div className="bg-white rounded-xl p-3 border border-pink-50">
                                  <p className="font-poppins text-xs text-pink-400">
                                    Style
                                  </p>

                                  <p className="font-poppins font-semibold text-pink-800 mt-1">
                                    {
                                      details.style
                                    }
                                  </p>
                                </div>

                                {details.type ===
                                  'custom' && (
                                  <>
                                    <div className="bg-white rounded-xl p-3 border border-pink-50">
                                      <p className="font-poppins text-xs text-pink-400">
                                        Embroidery
                                      </p>

                                      <p className="font-poppins font-semibold text-pink-800 mt-1">
                                        {
                                          details.embroidery
                                        }
                                      </p>
                                    </div>

                                    <div className="bg-white rounded-xl p-3 border border-pink-50">
                                      <p className="font-poppins text-xs text-pink-400">
                                        Embroidery Position
                                      </p>

                                      <p className="font-poppins font-semibold text-pink-800 mt-1">
                                        {
                                          details.embroideryPosition
                                        }
                                      </p>
                                    </div>

                                    {details.embroideryColor && (
                                      <div className="bg-white rounded-xl p-3 border border-pink-50">
                                        <p className="font-poppins text-xs text-pink-400">
                                          Embroidery Color
                                        </p>

                                        <div className="flex items-center gap-2 mt-1">
                                          <span
                                            className="w-4 h-4 rounded-full border border-pink-200 shrink-0"
                                            style={{
                                              backgroundColor:
                                                details.embroideryColor,
                                            }}
                                          />

                                          <p className="font-poppins font-semibold text-pink-800">
                                            {
                                              details.embroideryColor
                                            }
                                          </p>
                                        </div>
                                      </div>
                                    )}
                                  </>
                                )}
                              </div>

                              {/* Customizations */}
                              {customizationText && (
                                <div className="mt-4 bg-white rounded-xl p-4 border border-pink-50">
                                  <p className="font-poppins text-xs text-pink-400">
                                    Customization Details
                                  </p>

                                  <pre className="font-poppins text-sm text-pink-800 mt-2 whitespace-pre-wrap break-words">
                                    {
                                      customizationText
                                    }
                                  </pre>
                                </div>
                              )}

                              {/* Price */}
                              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mt-5 pt-4 border-t border-pink-100">
                                <div>
                                  <p className="font-poppins text-xs text-pink-400">
                                    Unit Price
                                  </p>

                                  <p className="font-playfair font-bold text-pink-700">
                                    ₹
                                    {details.unitPrice.toLocaleString(
                                      'en-IN'
                                    )}
                                  </p>
                                </div>

                                <div className="text-left sm:text-right">
                                  <p className="font-poppins text-xs text-pink-400">
                                    Item Total
                                  </p>

                                  <p className="font-playfair text-xl font-bold text-pink-800">
                                    ₹
                                    {details.totalPrice.toLocaleString(
                                      'en-IN'
                                    )}
                                  </p>
                                </div>
                              </div>
                            </div>
                          </div>
                        </div>
                      )
                    })}

                    {(!selectedOrder.orderItems ||
                      selectedOrder.orderItems.length ===
                        0) && (
                      <div className="text-center py-8 bg-pink-50 rounded-2xl">
                        <Package className="w-12 h-12 text-pink-300 mx-auto mb-3" />

                        <p className="font-poppins text-pink-700">
                          No individual
                          item details
                          were found
                          for this
                          order.
                        </p>

                        <p className="font-poppins text-sm text-pink-500 mt-1">
                          Check the
                          order_items
                          records and
                          their product
                          or design
                          relationships.
                        </p>
                      </div>
                    )}
                  </div>
                </div>

                {/* Timeline */}
                <div className="border-t border-pink-100 pt-6">
                  <h3 className="font-playfair text-lg font-bold text-pink-800 mb-4">
                    Order Timeline
                  </h3>

                  <div className="order-timeline space-y-4">
                    {selectedOrder.timeline.map(
                      (step, index) => {
                        const Icon =
                          statusIcons[
                            step
                          ] || Clock

                        return (
                          <motion.div
                            key={`${step}-${index}`}
                            initial={{
                              opacity: 0,
                              x: -20,
                            }}
                            animate={{
                              opacity: 1,
                              x: 0,
                            }}
                            transition={{
                              delay:
                                index *
                                0.1,
                              duration:
                                0.3,
                            }}
                            className="order-timeline-item"
                          >
                            <div className="flex items-start gap-3">
                              <Icon className="w-5 h-5 text-pink-500" />

                              <div className="flex-1">
                                <p className="font-playfair font-medium text-pink-800">
                                  {statusLabels[
                                    step
                                  ] ||
                                    step}
                                </p>

                                {step ===
                                  selectedOrder.status && (
                                  <span className="inline-block mt-1 px-2 py-0.5 bg-pink-100 text-pink-700 text-xs font-poppins rounded-full">
                                    Current
                                    Status
                                  </span>
                                )}
                              </div>
                            </div>
                          </motion.div>
                        )
                      }
                    )}
                  </div>
                </div>

                {/* Price summary */}
                <div className="grid md:grid-cols-3 gap-4 p-4 bg-pink-50 rounded-xl">
                  <div>
                    <p className="font-poppins text-sm text-pink-500">
                      Subtotal
                    </p>

                    <p className="font-playfair font-bold text-pink-700">
                      ₹
                      {selectedOrder.subtotal.toLocaleString(
                        'en-IN'
                      )}
                    </p>
                  </div>

                  <div>
                    <p className="font-poppins text-sm text-pink-500">
                      Shipping
                    </p>

                    <p className="font-playfair font-bold text-pink-700">
                      {selectedOrder.shipping ===
                      0
                        ? 'FREE'
                        : `₹${selectedOrder.shipping.toLocaleString(
                            'en-IN'
                          )}`}
                    </p>
                  </div>

                  <div>
                    <p className="font-poppins text-sm text-pink-500">
                      Discount
                    </p>

                    <p className="font-playfair font-bold text-green-600">
                      -₹
                      {selectedOrder.discount.toLocaleString(
                        'en-IN'
                      )}
                    </p>
                  </div>
                </div>

                {/* Total */}
                <div className="border-t border-pink-100 pt-4 flex flex-col md:flex-row md:justify-between md:items-center gap-4">
                  <div>
                    <p className="font-poppins text-sm text-pink-500">
                      Grand Total
                    </p>

                    <p className="font-playfair text-2xl font-bold bg-gradient-pink-dark bg-clip-text text-transparent">
                      ₹
                      {selectedOrder.total.toLocaleString(
                        'en-IN'
                      )}
                    </p>
                  </div>

                  {selectedOrder.tracking && (
                    <div className="btn-secondary flex items-center gap-2">
                      <Truck className="w-4 h-4" />

                      Tracking:{' '}
                      {
                        selectedOrder.tracking
                      }
                    </div>
                  )}
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}