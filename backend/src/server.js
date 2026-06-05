const app = require('./app')
const config = require('./config')

app.listen(config.port, () => {
  console.log(`MBS backend running on port ${config.port} [${config.nodeEnv}]`)
})
