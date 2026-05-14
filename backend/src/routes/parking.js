const Router = require('@koa/router')
const parkingSvc = require('../services/parkingService')

const router = new Router()

router.get('/parking/slots', async ctx => {
  ctx.body = await parkingSvc.listSlots(ctx.query)
})

module.exports = router
