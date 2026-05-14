exports.up = knex => knex.schema.createTable('order_status_history', t => {
  t.increments('id').primary()
  t.integer('order_id').notNullable().references('id').inTable('orders').onDelete('CASCADE')
  t.string('status', 20).notNullable()
  t.timestamp('time').defaultTo(knex.fn.now())
  t.integer('operator_id').references('id').inTable('users').onDelete('SET NULL')
  t.string('operator_role', 20)
  t.string('operator_name', 100)
})

exports.down = knex => knex.schema.dropTable('order_status_history')
