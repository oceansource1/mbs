module.exports = async (ctx, next) => {
  try {
    await next()
  } catch (err) {
    const status = err.status || err.statusCode || 500
    ctx.status = status
    ctx.body = {
      code: status,
      message: err.message || 'Internal Server Error',
      data: null,
    }
  }
}
