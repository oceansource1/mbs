const Koa = require('koa')
const cors = require('@koa/cors')
const { koaBody } = require('koa-body')
const config = require('./config')
const errorHandler = require('./middlewares/errorHandler')
const currentUser = require('./middlewares/currentUser')
const router = require('./routes')

const app = new Koa()

app.use(cors({
  origin: ctx => {
    const allowed = [config.frontendUrl, 'http://localhost:5173', 'http://localhost:5174']
    return allowed.includes(ctx.header.origin) ? ctx.header.origin : allowed[0]
  },
  allowMethods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
  allowHeaders: ['Content-Type', 'X-User-Id'],
  credentials: true,
}))

app.use(errorHandler)

// 统一成功响应包装，路由层只需 ctx.body = data
app.use(async (ctx, next) => {
  await next()
  if (ctx.body !== undefined) {
    ctx.body = { code: 0, message: 'ok', data: ctx.body }
  }
})

app.use(koaBody())
app.use(currentUser)
app.use(router.routes())
app.use(router.allowedMethods())

module.exports = app
