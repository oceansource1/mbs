const bcrypt = require('bcryptjs')
const db = require('../db/knex')

const ROLE_NAME = { admin: 'Admin', customer: 'Customer', vip: 'VIP Member', staff: 'Staff' }

async function login({ username, password, role }) {
  const user = await db('users').where({ username }).first()
  if (!user) {
    const err = new Error('Invalid username or password')
    err.status = 401
    throw err
  }
  const valid = await bcrypt.compare(password, user.password)
  if (!valid) {
    const err = new Error('Invalid username or password')
    err.status = 401
    throw err
  }
  if (role && user.role !== role) {
    const err = new Error(`This account is not a ${role} account`)
    err.status = 401
    throw err
  }
  return {
    userInfo: {
      id: user.id,
      username: user.username,
      displayName: user.display_name,
      role: user.role,
      roleName: ROLE_NAME[user.role] || user.role,
      email: user.email,
      phone: user.phone,
      department: user.department,
      status: user.status,
    },
  }
}

module.exports = { login }
