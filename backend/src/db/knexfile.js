require('dotenv').config({ path: require('path').resolve(__dirname, '../../.env') })

module.exports = {
  client: 'pg',
  connection: process.env.DATABASE_URL || 'postgresql://mbs:mbs_pass@localhost:5432/mbs_db',
  migrations: {
    directory: './migrations',
  },
  seeds: {
    directory: '../../seeds',
  },
}
