exports.up = knex => knex.schema.createTable('dispatch_tasks', t => {
  t.increments('id').primary()
  t.string('task_no', 30).unique().notNullable()
  t.integer('order_id').references('id').inTable('orders').onDelete('CASCADE')
  t.string('order_no', 30)
  t.string('plate_number', 20)
  t.boolean('is_vip').defaultTo(false)
  t.string('type', 20).notNullable()      // Parking | Retrieval | Pick Up
  t.string('priority', 10).defaultTo('Normal')
  t.string('status', 20).defaultTo('Waiting')
  t.string('location', 100)
  t.string('target', 100)
  t.string('selected_slot', 20)           // 预分配/已分配的停车位 code
  t.integer('assigned_staff_id').references('id').inTable('users').onDelete('SET NULL')
  t.boolean('staff_confirmed').defaultTo(false)
  t.boolean('customer_confirmed').defaultTo(false)
  t.timestamp('requested_at').defaultTo(knex.fn.now())
  t.timestamp('updated_at').defaultTo(knex.fn.now())
})

exports.down = knex => knex.schema.dropTable('dispatch_tasks')
