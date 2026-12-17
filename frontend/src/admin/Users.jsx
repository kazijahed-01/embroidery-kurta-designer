import { useEffect, useState } from 'react'
import { supabase } from '../lib/supabase'
import { motion, AnimatePresence } from 'framer-motion'
import {
  Search,
  User,
  Edit,
  Ban,
  Eye,
  Download,
} from 'lucide-react'
import toast from 'react-hot-toast'

function formatDate(date) {
  if (!date) return '—'

  const parsed = new Date(date)

  if (Number.isNaN(parsed.getTime())) return '—'

  return parsed.toLocaleDateString('en-IN', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  })
}

function getStatus(user) {
  const status = String(user.status || '').toLowerCase()

  if (['active', 'inactive', 'new', 'banned'].includes(status)) {
    return status
  }

  if (!user.created_at) return 'active'

  const created = new Date(user.created_at)
  const daysSinceJoined =
    (Date.now() - created.getTime()) / (1000 * 60 * 60 * 24)

  return daysSinceJoined <= 7 ? 'new' : 'active'
}

function getRole(user) {
  const role = String(user.role || 'user').toLowerCase()

  if (['admin', 'vip', 'user'].includes(role)) {
    return role
  }

  return 'user'
}

function getStatusConfig(status) {
  switch (status) {
    case 'active':
      return {
        label: 'Active',
        color: 'bg-green-100 text-green-700',
        icon: '🟢',
      }
    case 'inactive':
      return {
        label: 'Inactive',
        color: 'bg-gray-100 text-gray-700',
        icon: '⚪',
      }
    case 'new':
      return {
        label: 'New',
        color: 'bg-blue-100 text-blue-700',
        icon: '🔵',
      }
    case 'banned':
      return {
        label: 'Banned',
        color: 'bg-red-100 text-red-700',
        icon: '🔴',
      }
    default:
      return {
        label: status || 'Unknown',
        color: 'bg-gray-100 text-gray-700',
        icon: '⚪',
      }
  }
}

function getRoleConfig(role) {
  switch (role) {
    case 'admin':
      return {
        label: 'Admin',
        color: 'bg-purple-100 text-purple-700',
        icon: '👑',
      }
    case 'vip':
      return {
        label: 'VIP',
        color: 'bg-amber-100 text-amber-700',
        icon: '⭐',
      }
    default:
      return {
        label: 'User',
        color: 'bg-pink-100 text-pink-700',
        icon: '👤',
      }
  }
}

function mapCustomer(profile, orders) {
  const customerOrders = orders.filter(
    (order) => order.user_id === profile.id
  )

  const totalSpent = customerOrders.reduce((sum, order) => {
    const status = String(order.status || '').toLowerCase()

    // Exclude cancelled orders from customer spending.
    if (status === 'cancelled' || status === 'canceled') {
      return sum
    }

    return sum + Number(order.total || 0)
  }, 0)

  const lastOrderDate = customerOrders.reduce((latest, order) => {
    if (!order.created_at) return latest

    const orderDate = new Date(order.created_at)

    if (Number.isNaN(orderDate.getTime())) return latest

    return !latest || orderDate > latest ? orderDate : latest
  }, null)

  return {
    id: profile.id,
    name: profile.name || 'Customer',
    email: profile.email || 'No email',
    phone: profile.phone || 'Not provided',
    avatar: '👤',
    orders: customerOrders.length,
    totalSpent,
    status: getStatus(profile),
    role: getRole(profile),
    joined: profile.created_at || null,
    lastActive: profile.updated_at || lastOrderDate?.toISOString() || profile.created_at || null,
    addresses: null,
    customerOrders,
  }
}

export function AdminUsers() {
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [searchQuery, setSearchQuery] = useState('')
  const [statusFilter, setStatusFilter] = useState('all')
  const [roleFilter, setRoleFilter] = useState('all')
  const [selectedUser, setSelectedUser] = useState(null)
  const [sortBy, setSortBy] = useState('joined')

  useEffect(() => {
    let active = true

    async function loadUsers() {
      setLoading(true)
      setError('')

      try {
        const [profilesResult, ordersResult] = await Promise.all([
          supabase.from('profiles').select('*'),
          supabase
            .from('orders')
            .select('id, user_id, order_number, total, status, created_at')
            .order('created_at', { ascending: false }),
        ])

        if (profilesResult.error) throw profilesResult.error
        if (ordersResult.error) throw ordersResult.error

        const profiles = profilesResult.data || []
        const orders = ordersResult.data || []

        const customers = profiles.map((profile) =>
          mapCustomer(profile, orders)
        )

        if (active) {
          setUsers(customers)
        }
      } catch (err) {
        console.error('Error loading users:', err)

        if (active) {
          setError(
            err.message ||
              'Unable to load customer information from Supabase.'
          )
        }
      } finally {
        if (active) setLoading(false)
      }
    }

    loadUsers()

    return () => {
      active = false
    }
  }, [])

  const filteredUsers = users.filter((user) => {
    const query = searchQuery.toLowerCase()

    const matchesSearch =
      user.name.toLowerCase().includes(query) ||
      user.email.toLowerCase().includes(query) ||
      user.phone.toLowerCase().includes(query) ||
      String(user.id).toLowerCase().includes(query)

    const matchesStatus =
      statusFilter === 'all' || user.status === statusFilter

    const matchesRole =
      roleFilter === 'all' || user.role === roleFilter

    return matchesSearch && matchesStatus && matchesRole
  })

  const sortedUsers = [...filteredUsers].sort((a, b) => {
    switch (sortBy) {
      case 'name':
        return a.name.localeCompare(b.name)
      case 'orders':
        return b.orders - a.orders
      case 'spent':
        return b.totalSpent - a.totalSpent
      case 'joined':
        return new Date(b.joined || 0) - new Date(a.joined || 0)
      case 'active':
        return new Date(b.lastActive || 0) - new Date(a.lastActive || 0)
      default:
        return 0
    }
  })

  const totalCustomers = users.filter(
    (user) => user.role !== 'admin'
  ).length

  const activeCustomers = users.filter(
    (user) => user.status === 'active' && user.role !== 'admin'
  ).length

  const vipCustomers = users.filter(
    (user) => user.role === 'vip'
  ).length

  const startOfMonth = new Date()
  startOfMonth.setDate(1)
  startOfMonth.setHours(0, 0, 0, 0)

  const newThisMonth = users.filter((user) => {
    if (!user.joined) return false

    const joined = new Date(user.joined)

    return joined >= startOfMonth && user.role !== 'admin'
  }).length

  function exportUsers() {
    if (sortedUsers.length === 0) {
      toast.error('There are no users to export.')
      return
    }

    const headers = [
      'Customer ID',
      'Name',
      'Email',
      'Phone',
      'Role',
      'Status',
      'Orders',
      'Total Spent',
      'Joined',
      'Last Active',
    ]

    const escapeCsv = (value) =>
      `"${String(value ?? '').replace(/"/g, '""')}"`

    const rows = sortedUsers.map((user) => [
      user.id,
      user.name,
      user.email,
      user.phone,
      user.role,
      user.status,
      user.orders,
      user.totalSpent,
      formatDate(user.joined),
      formatDate(user.lastActive),
    ])

    const csv = [headers, ...rows]
      .map((row) => row.map(escapeCsv).join(','))
      .join('\r\n')

    const blob = new Blob(['\uFEFF' + csv], {
      type: 'text/csv;charset=utf-8;',
    })

    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = 'thread-and-bloom-users.csv'
    document.body.appendChild(link)
    link.click()
    link.remove()
    URL.revokeObjectURL(url)
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.5 }}
        className="flex flex-col md:flex-row md:items-center md:justify-between gap-4"
      >
        <div>
          <h1 className="font-playfair text-3xl md:text-4xl font-bold bg-gradient-pink-dark bg-clip-text text-transparent">
            User Management 👥
          </h1>
          <p className="font-poppins text-pink-500 mt-1">
            Manage customer accounts and view real customer details ✨
          </p>
        </div>

        <button
          onClick={exportUsers}
          className="btn-secondary flex items-center gap-2"
        >
          <Download className="w-4 h-4" />
          Export Users
        </button>
      </motion.div>

      {/* Summary cards */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1, duration: 0.5 }}
        className="grid grid-cols-2 md:grid-cols-4 gap-4"
      >
        <div className="card-elevated p-6 text-center bg-pink-50">
          <p className="font-poppins text-sm text-pink-500">Total Customers</p>
          <p className="font-playfair text-3xl font-bold text-pink-600 mt-1">
            {totalCustomers}
          </p>
        </div>

        <div className="card-elevated p-6 text-center bg-green-50">
          <p className="font-poppins text-sm text-green-600">Active Customers</p>
          <p className="font-playfair text-3xl font-bold text-green-600 mt-1">
            {activeCustomers}
          </p>
        </div>

        <div className="card-elevated p-6 text-center bg-amber-50">
          <p className="font-poppins text-sm text-amber-600">VIP Customers</p>
          <p className="font-playfair text-3xl font-bold text-amber-600 mt-1">
            {vipCustomers}
          </p>
        </div>

        <div className="card-elevated p-6 text-center bg-blue-50">
          <p className="font-poppins text-sm text-blue-600">New This Month</p>
          <p className="font-playfair text-3xl font-bold text-blue-600 mt-1">
            {newThisMonth}
          </p>
        </div>
      </motion.div>

      {/* Search and filters */}
      <motion.div
        initial={{ opacity: 0, y: 20 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.15, duration: 0.5 }}
        className="card-elevated p-4"
      >
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-5 h-5 text-pink-400" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search customers by name, email or ID..."
              className="input-field pl-10"
            />
          </div>

          <div className="flex flex-wrap gap-3">
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value)}
              className="input-field max-w-[150px]"
            >
              <option value="all">All Status</option>
              <option value="active">Active</option>
              <option value="inactive">Inactive</option>
              <option value="new">New</option>
              <option value="banned">Banned</option>
            </select>

            <select
              value={roleFilter}
              onChange={(e) => setRoleFilter(e.target.value)}
              className="input-field max-w-[150px]"
            >
              <option value="all">All Roles</option>
              <option value="user">User</option>
              <option value="vip">VIP</option>
              <option value="admin">Admin</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value)}
              className="input-field max-w-[180px]"
            >
              <option value="joined">Joined Date</option>
              <option value="name">Name</option>
              <option value="orders">Orders (High to Low)</option>
              <option value="spent">Total Spent (High to Low)</option>
              <option value="active">Last Active</option>
            </select>
          </div>
        </div>
      </motion.div>

      {/* Loading */}
      {loading && (
        <div className="card-elevated p-12 text-center">
          <User className="w-10 h-10 text-pink-400 mx-auto mb-3 animate-pulse" />
          <p className="font-poppins text-pink-500">
            Loading real customer details from Supabase...
          </p>
        </div>
      )}

      {/* Error */}
      {!loading && error && (
        <div className="card-elevated p-6">
          <p className="font-poppins text-red-600">
            Could not load customer details: {error}
          </p>
          <p className="font-poppins text-sm text-gray-500 mt-2">
            Make sure your Supabase connection and Row Level Security policies
            allow your admin account to read the profiles and orders tables.
          </p>
          <button
            onClick={() => window.location.reload()}
            className="btn-secondary mt-4"
          >
            Try Again
          </button>
        </div>
      )}

      {/* Customers table */}
      {!loading && !error && (
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.2, duration: 0.5 }}
          className="card-elevated overflow-hidden"
        >
          <div className="overflow-x-auto">
            <table className="admin-table">
              <thead>
                <tr>
                  <th>Customer</th>
                  <th>Contact</th>
                  <th>Role</th>
                  <th>Status</th>
                  <th>Orders</th>
                  <th>Total Spent</th>
                  <th>Joined</th>
                  <th>Last Active</th>
                  <th>Actions</th>
                </tr>
              </thead>

              <tbody>
                {sortedUsers.map((user, index) => {
                  const roleConfig = getRoleConfig(user.role)
                  const statusConfig = getStatusConfig(user.status)

                  return (
                    <motion.tr
                      key={user.id}
                      initial={{ opacity: 0, x: -20 }}
                      animate={{ opacity: 1, x: 0 }}
                      transition={{ delay: index * 0.03, duration: 0.3 }}
                    >
                      <td>
                        <div className="flex items-center gap-3">
                          <span className="text-2xl">{user.avatar}</span>
                          <div>
                            <p className="font-playfair font-bold text-pink-800">
                              {user.name}
                            </p>
                            <p
                              className="font-poppins text-xs text-pink-400"
                              title={String(user.id)}
                            >
                              ID: {String(user.id).slice(0, 8)}
                            </p>
                          </div>
                        </div>
                      </td>

                      <td>
                        <div className="space-y-1">
                          <p className="font-poppins text-sm text-pink-700">
                            {user.email}
                          </p>
                          <p className="font-poppins text-xs text-pink-500">
                            {user.phone}
                          </p>
                        </div>
                      </td>

                      <td>
                        <span
                          className={`px-2 py-1 rounded-full text-xs font-poppins ${roleConfig.color}`}
                        >
                          {roleConfig.icon} {roleConfig.label}
                        </span>
                      </td>

                      <td>
                        <span
                          className={`px-3 py-1 rounded-full text-xs font-poppins font-medium ${statusConfig.color}`}
                        >
                          {statusConfig.icon} {statusConfig.label}
                        </span>
                      </td>

                      <td className="font-poppins text-gray-600">
                        {user.orders}
                      </td>

                      <td className="font-playfair font-bold text-pink-700">
                        ₹{user.totalSpent.toLocaleString('en-IN')}
                      </td>

                      <td className="font-poppins text-sm text-pink-500">
                        {formatDate(user.joined)}
                      </td>

                      <td className="font-poppins text-sm text-pink-500">
                        {formatDate(user.lastActive)}
                      </td>

                      <td>
                        <div className="flex items-center gap-1">
                          <button
                            onClick={() => setSelectedUser(user)}
                            className="p-2 rounded-lg text-pink-500 hover:bg-pink-100"
                            aria-label="View customer details"
                          >
                            <Eye className="w-4 h-4" />
                          </button>

                          {user.role !== 'admin' && (
                            <button
                              onClick={() =>
                                toast('Customer editing is not connected yet.')
                              }
                              className="p-2 rounded-lg text-pink-500 hover:bg-pink-100"
                              aria-label="Edit customer"
                            >
                              <Edit className="w-4 h-4" />
                            </button>
                          )}

                          {user.role !== 'admin' && (
                            <button
                              onClick={() =>
                                toast('Customer blocking is not connected yet.')
                              }
                              className="p-2 rounded-lg text-rose-500 hover:bg-rose-100"
                              aria-label="Block customer"
                            >
                              <Ban className="w-4 h-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </motion.tr>
                  )
                })}
              </tbody>
            </table>
          </div>

          {sortedUsers.length === 0 && (
            <div className="p-12 text-center">
              <Search className="w-12 h-12 text-pink-300 mx-auto mb-3" />
              <p className="font-poppins text-pink-500">
                {users.length === 0
                  ? 'No profiles were returned from your database.'
                  : 'No customers match your search or filters.'}
              </p>
            </div>
          )}
        </motion.div>
      )}

      {/* Customer details modal */}
      <AnimatePresence>
        {selectedUser && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm"
            onClick={() => setSelectedUser(null)}
          >
            <motion.div
              initial={{ scale: 0.9, opacity: 0 }}
              animate={{ scale: 1, opacity: 1 }}
              exit={{ scale: 0.9, opacity: 0 }}
              className="relative w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-white rounded-3xl"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="p-6 border-b border-pink-100 flex items-center justify-between gap-4">
                <h2 className="font-playfair text-xl md:text-2xl font-bold text-pink-800">
                  Customer Details
                </h2>

                <button
                  onClick={() => setSelectedUser(null)}
                  className="p-2 rounded-xl text-pink-500 hover:bg-pink-100"
                  aria-label="Close customer details"
                >
                  ✕
                </button>
              </div>

              <div className="p-6 space-y-6">
                {/* Customer profile */}
                <div className="flex items-center gap-5">
                  <span className="text-5xl">{selectedUser.avatar}</span>
                  <div className="min-w-0">
                    <h3 className="font-playfair text-2xl font-bold text-pink-800">
                      {selectedUser.name}
                    </h3>
                    <p className="font-poppins text-pink-500 break-words">
                      {selectedUser.email}
                    </p>
                    <p className="font-poppins text-xs text-gray-500 mt-1 break-all">
                      Customer ID: {selectedUser.id}
                    </p>

                    <div className="flex flex-wrap gap-2 mt-3">
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-poppins ${getRoleConfig(selectedUser.role).color}`}
                      >
                        {getRoleConfig(selectedUser.role).icon}{' '}
                        {getRoleConfig(selectedUser.role).label}
                      </span>

                      <span
                        className={`px-3 py-1 rounded-full text-xs font-poppins ${getStatusConfig(selectedUser.status).color}`}
                      >
                        {getStatusConfig(selectedUser.status).icon}{' '}
                        {getStatusConfig(selectedUser.status).label}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Customer statistics */}
                <div className="grid md:grid-cols-3 gap-4 p-4 bg-pink-50 rounded-xl">
                  <div className="text-center">
                    <p className="font-poppins text-sm text-pink-500">
                      Total Orders
                    </p>
                    <p className="font-playfair text-2xl font-bold text-pink-700">
                      {selectedUser.orders}
                    </p>
                  </div>

                  <div className="text-center">
                    <p className="font-poppins text-sm text-pink-500">
                      Total Spent
                    </p>
                    <p className="font-playfair text-2xl font-bold text-pink-700">
                      ₹{selectedUser.totalSpent.toLocaleString('en-IN')}
                    </p>
                  </div>

                  <div className="text-center">
                    <p className="font-poppins text-sm text-pink-500">
                      Average Order
                    </p>
                    <p className="font-playfair text-2xl font-bold text-pink-700">
                      ₹
                      {selectedUser.orders > 0
                        ? Math.round(
                            selectedUser.totalSpent / selectedUser.orders
                          ).toLocaleString('en-IN')
                        : '0'}
                    </p>
                  </div>
                </div>

                {/* Account information */}
                <div className="border-t border-pink-100 pt-6">
                  <h3 className="font-playfair text-lg font-bold text-pink-800 mb-4">
                    Account Information
                  </h3>

                  <div className="grid md:grid-cols-2 gap-4">
                    <div className="p-4 bg-pink-50 rounded-xl">
                      <p className="font-poppins text-sm text-pink-500">
                        Member Since
                      </p>
                      <p className="font-playfair font-medium text-pink-800 mt-1">
                        {formatDate(selectedUser.joined)}
                      </p>
                    </div>

                    <div className="p-4 bg-pink-50 rounded-xl">
                      <p className="font-poppins text-sm text-pink-500">
                        Last Active
                      </p>
                      <p className="font-playfair font-medium text-pink-800 mt-1">
                        {formatDate(selectedUser.lastActive)}
                      </p>
                    </div>

                    <div className="p-4 bg-pink-50 rounded-xl">
                      <p className="font-poppins text-sm text-pink-500">
                        Phone
                      </p>
                      <p className="font-playfair font-medium text-pink-800 mt-1">
                        {selectedUser.phone}
                      </p>
                    </div>

                    <div className="p-4 bg-pink-50 rounded-xl">
                      <p className="font-poppins text-sm text-pink-500">
                        Saved Addresses
                      </p>
                      <p className="font-playfair font-medium text-pink-800 mt-1">
                        {selectedUser.addresses === null
                          ? 'Not loaded'
                          : selectedUser.addresses}
                      </p>
                    </div>
                  </div>
                </div>

                {/* Real order history */}
                <div className="border-t border-pink-100 pt-6">
                  <h3 className="font-playfair text-lg font-bold text-pink-800 mb-4">
                    Order History
                  </h3>

                  {selectedUser.customerOrders.length === 0 ? (
                    <div className="p-4 bg-pink-50 rounded-xl">
                      <p className="font-poppins text-pink-600">
                        This customer has no orders linked to their profile.
                      </p>
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {selectedUser.customerOrders.map((order) => (
                        <div
                          key={order.id}
                          className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 p-4 bg-pink-50 rounded-xl"
                        >
                          <div>
                            <p className="font-poppins font-medium text-pink-800">
                              {order.order_number || String(order.id).slice(0, 8)}
                            </p>
                            <p className="font-poppins text-sm text-pink-500">
                              {formatDate(order.created_at)}
                            </p>
                            <p className="font-poppins text-xs text-gray-500 mt-1">
                              Status: {order.status || 'Unknown'}
                            </p>
                          </div>

                          <p className="font-playfair font-bold text-pink-700">
                            ₹{Number(order.total || 0).toLocaleString('en-IN')}
                          </p>
                        </div>
                      ))}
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