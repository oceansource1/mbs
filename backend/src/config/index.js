require('dotenv').config()

module.exports = {
  port: process.env.PORT || 3000,
  nodeEnv: process.env.NODE_ENV || 'development',
  databaseUrl: process.env.DATABASE_URL || 'postgresql://mbs:mbs_pass@localhost:5432/mbs_db',
  frontendUrl: process.env.FRONTEND_URL || 'http://localhost:5173',
}
