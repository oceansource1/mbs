const Router = require('@koa/router')
const authRouter = require('./auth')
const usersRouter = require('./users')
const homeRouter = require('./home')
const ordersRouter = require('./orders')
const parkingRouter = require('./parking')
const dispatchRouter = require('./dispatch')

const router = new Router({ prefix: '/api' })

router.use(authRouter.routes())
router.use(usersRouter.routes())
router.use(homeRouter.routes())
router.use(ordersRouter.routes())
router.use(parkingRouter.routes())
router.use(dispatchRouter.routes())

module.exports = router
