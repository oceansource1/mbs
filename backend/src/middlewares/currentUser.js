const db = require('../db/knex')

module.exports = async (ctx, next) => {
  const userId = ctx.headers['x-user-id']
  if (userId) {
    const user = await db('users').where({ id: userId }).first()
    ctx.user = user || null
  } else {
    ctx.user = null
  }
  await next()
}
