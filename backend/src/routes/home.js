const Router = require('@koa/router')
const homeSvc = require('../services/homeService')

const router = new Router()

router.get('/admin/dashboard', async ctx => {
  ctx.body = await homeSvc.adminDashboard()
})

router.get('/customer/dashboard', async ctx => {
  if (!ctx.user) { ctx.status = 401; ctx.body = { code: 401, message: 'Unauthorized', data: null }; return }
  ctx.body = await homeSvc.customerDashboard(ctx.user.id)
})

router.get('/staff/dashboard', async ctx => {
  if (!ctx.user) { ctx.status = 401; ctx.body = { code: 401, message: 'Unauthorized', data: null }; return }
  ctx.body = await homeSvc.staffDashboard(ctx.user.id)
})

module.exports = router
