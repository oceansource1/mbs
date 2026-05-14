const Router = require('@koa/router')
const dispatchSvc = require('../services/dispatchService')

const router = new Router()

router.get('/dispatch/board', async ctx => {
  ctx.body = await dispatchSvc.getBoard()
})

router.patch('/staff/tasks/:id/staff-confirm', async ctx => {
  ctx.body = await dispatchSvc.staffConfirm(ctx.params.id, ctx.user)
})

// 通过 order id 触发 staff-confirm（订单详情页使用）
router.patch('/staff/orders/:orderId/staff-confirm', async ctx => {
  const task = await require('../db/knex')('dispatch_tasks')
    .where({ order_id: ctx.params.orderId })
    .whereIn('status', ['Waiting', 'In Progress'])
    .first()
  if (!task) {
    ctx.status = 404
    ctx.body = { code: 404, message: 'No active dispatch task found for this order', data: null }
    return
  }
  ctx.body = await dispatchSvc.staffConfirm(task.id, ctx.user)
})

module.exports = router
