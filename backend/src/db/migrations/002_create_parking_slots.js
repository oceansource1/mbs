exports.up = knex => knex.schema.createTable('parking_slots', t => {
  t.increments('id').primary()
  t.string('code', 20).unique().notNullable()
  t.string('zone', 1).notNullable()
  t.string('status', 20).defaultTo('Available')
  t.string('plate_number', 20)
  t.string('order_no', 30)
  t.string('vehicle_type', 100)
  t.timestamp('occupied_since')
  t.timestamps(true, true)
})

exports.down = knex => knex.schema.dropTable('parking_slots')
