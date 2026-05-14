exports.up = knex => knex.schema.createTable('users', t => {
  t.increments('id').primary()
  t.string('username', 50).unique().notNullable()
  t.string('password', 255).notNullable()
  t.string('display_name', 100)
  t.string('role', 20).notNullable()  // admin | customer | vip | staff
  t.string('email', 100)
  t.string('phone', 30)
  t.string('department', 100)
  t.string('status', 30).defaultTo('Active')
  t.timestamps(true, true)
})

exports.down = knex => knex.schema.dropTable('users')
