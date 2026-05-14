const Router = require('@koa/router')
const Joi = require('joi')
const validate = require('../middlewares/validate')
const orderSvc = require('../services/orderService')

const router = new Router()

router.get('/orders', async ctx => {
  ctx.body = await orderSvc.listOrders(ctx.query, ctx.user)
})

router.post('/orders',
  validate(Joi.object({
    customerName: Joi.string().required(),
    phone: Joi.string().required(),
    isVip: Joi.boolean().default(false),
    plateNumber: Joi.string().required(),
    vehicleType: Joi.string().required(),
    serviceType: Joi.string().valid('Parking', 'Retrieval', 'Pick Up').required(),
    dropOffLocation: Joi.string().required(),
    pickupLocation: Joi.string().required(),
    expectedPickupTime: Joi.string().optional().allow('', null),
    remarks: Joi.string().optional().allow(''),
  })),
  async ctx => {
    ctx.body = await orderSvc.createOrder(ctx.request.body, ctx.user)
  }
)

router.get('/orders/:id', async ctx => {
  ctx.body = await orderSvc.getOrder(ctx.params.id, ctx.user)
})

router.patch('/orders/:id/status',
  validate(Joi.object({
    status: Joi.string().valid('Waiting', 'In Progress', 'Completed', 'Cancelled').required(),
  })),
  async ctx => {
    ctx.body = await orderSvc.updateStatus(ctx.params.id, ctx.request.body.status, ctx.user)
  }
)

router.patch('/customer/orders/:id/pickup-confirm', async ctx => {
  ctx.body = await orderSvc.pickupConfirm(ctx.params.id, ctx.user)
})

module.exports = router
