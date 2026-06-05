const validate = (schema, target = 'body') => async (ctx, next) => {
  const data = target === 'body' ? ctx.request.body : ctx.query
  const { error, value } = schema.validate(data, { abortEarly: false, stripUnknown: true })
  if (error) {
    ctx.status = 400
    ctx.body = { code: 400, message: error.details.map(d => d.message).join('; '), data: null }
    return
  }
  if (target === 'body') ctx.request.body = value
  else ctx.validatedQuery = value
  await next()
}

module.exports = validate
