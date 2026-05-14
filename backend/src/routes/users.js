const Router = require('@koa/router')
const Joi = require('joi')
const validate = require('../middlewares/validate')
const db = require('../db/knex')

const router = new Router()

const ROLE_NAME = { admin: 'Admin', customer: 'Customer', vip: 'VIP Member', staff: 'Staff' }

function formatUser(u) {
  return {
    id: u.id, username: u.username, displayName: u.display_name,
    role: u.role, roleName: ROLE_NAME[u.role] || u.role,
    email: u.email, phone: u.phone, department: u.department, status: u.status,
  }
}

router.get('/users/me', async ctx => {
  if (!ctx.user) { ctx.status = 401; ctx.body = { code: 401, message: 'Unauthorized', data: null }; return }
  ctx.body = formatUser(ctx.user)
})

router.put('/users/me',
  validate(Joi.object({
    displayName: Joi.string().optional(),
    phone: Joi.string().optional(),
    email: Joi.string().email().optional(),
  })),
  async ctx => {
    if (!ctx.user) { ctx.status = 401; ctx.body = { code: 401, message: 'Unauthorized', data: null }; return }
    const { displayName, phone, email } = ctx.request.body
    const update = {}
    if (displayName !== undefined) update.display_name = displayName
    if (phone !== undefined) update.phone = phone
    if (email !== undefined) update.email = email
    const [updated] = await db('users').where({ id: ctx.user.id }).update(update).returning('*')
    ctx.body = formatUser(updated)
  }
)

module.exports = router
