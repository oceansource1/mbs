const Router = require('@koa/router')
const Joi = require('joi')
const validate = require('../middlewares/validate')
const authService = require('../services/authService')

const router = new Router()

router.post('/auth/login',
  validate(Joi.object({
    username: Joi.string().required(),
    password: Joi.string().required(),
    role: Joi.string().optional(),
  })),
  async ctx => {
    ctx.body = await authService.login(ctx.request.body)
  }
)

router.post('/auth/logout', async ctx => {
  ctx.body = null
})

module.exports = router
