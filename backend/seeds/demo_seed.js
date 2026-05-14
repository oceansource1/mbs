const bcrypt = require('bcryptjs')

const ago = (minutes) => new Date(Date.now() - minutes * 60 * 1000)
const daysAgo = (days, hour = 10, min = 0) => {
  const d = new Date()
  d.setDate(d.getDate() - days)
  d.setHours(hour, min, 0, 0)
  return d
}

exports.seed = async function (knex) {
  await knex('dispatch_tasks').del()
  await knex('order_status_history').del()
  await knex('orders').del()
  await knex('parking_slots').del()
  await knex('users').del()

  const hash = (pw) => bcrypt.hashSync(pw, 10)

  // ─────────────────────────────────────────────
  // 1. USERS
  // ─────────────────────────────────────────────
  // 员工设计：
  //   staff1~6：每人负责 1 个进行中任务（Busy）
  //   staff7~8：空闲（Available），用于演示新建订单时自动分配
  // ─────────────────────────────────────────────
  const users = await knex('users').insert([
    { username: 'admin',     password: hash('admin123'), display_name: 'Admin Manager',  role: 'admin',    email: 'admin@mbs.sg',   phone: '61234000', department: 'Management',      status: 'Active' },
    { username: 'customer1', password: hash('demo123'),  display_name: 'Alice Tan',      role: 'customer', email: 'alice@email.sg', phone: '91234561', department: 'Guest',           status: 'Active' },
    { username: 'customer2', password: hash('demo123'),  display_name: 'Bob Chen',       role: 'customer', email: 'bob@email.sg',   phone: '91234562', department: 'Guest',           status: 'Active' },
    { username: 'vip1',      password: hash('demo123'),  display_name: 'David Lim',      role: 'vip',      email: 'david@email.sg', phone: '91234563', department: 'VIP Member',      status: 'Active' },
    { username: 'vip2',      password: hash('demo123'),  display_name: 'Sarah Wong',     role: 'vip',      email: 'sarah@email.sg', phone: '91234564', department: 'VIP Member',      status: 'Active' },
    // Busy staff（各负责 1 个进行中任务）
    { username: 'staff1',    password: hash('demo123'),  display_name: 'Mike Tan',       role: 'staff', email: 'mike@mbs.sg',    phone: '81234561', department: 'Valet - Zone A', status: 'Busy' },
    { username: 'staff2',    password: hash('demo123'),  display_name: 'Jenny Liu',      role: 'staff', email: 'jenny@mbs.sg',   phone: '81234562', department: 'Valet - Zone B', status: 'Busy' },
    { username: 'staff3',    password: hash('demo123'),  display_name: 'Ray Kumar',      role: 'staff', email: 'ray@mbs.sg',     phone: '81234563', department: 'Valet - Zone A', status: 'Busy' },
    { username: 'staff4',    password: hash('demo123'),  display_name: 'Wei Chen',       role: 'staff', email: 'wei@mbs.sg',     phone: '81234564', department: 'Valet - Zone B', status: 'Busy' },
    { username: 'staff5',    password: hash('demo123'),  display_name: 'Priya Nair',     role: 'staff', email: 'priya@mbs.sg',   phone: '81234565', department: 'Valet - Zone A', status: 'Busy' },
    { username: 'staff6',    password: hash('demo123'),  display_name: 'Tom Lee',        role: 'staff', email: 'tom@mbs.sg',     phone: '81234566', department: 'Valet - Zone B', status: 'Busy' },
    // Available staff（演示新建订单时自动分配）
    { username: 'staff7',    password: hash('demo123'),  display_name: 'Amir Hassan',    role: 'staff', email: 'amir@mbs.sg',    phone: '81234567', department: 'Valet - Zone A', status: 'Available' },
    { username: 'staff8',    password: hash('demo123'),  display_name: 'Lin Xiao',       role: 'staff', email: 'lin@mbs.sg',     phone: '81234568', department: 'Valet - Zone B', status: 'Available' },
  ]).returning('*')

  const u = {}
  users.forEach(user => { u[user.username] = user })

  // ─────────────────────────────────────────────
  // 2. PARKING SLOTS (30 slots)
  // ─────────────────────────────────────────────
  const slotRows = []
  for (let z of ['A', 'B', 'C']) {
    for (let i = 1; i <= 10; i++) {
      slotRows.push({ code: `${z}-${String(i).padStart(2, '0')}`, zone: z, status: 'Available' })
    }
  }
  const slots = await knex('parking_slots').insert(slotRows).returning('*')
  const slot = {}
  slots.forEach(s => { slot[s.code] = s })

  // ─────────────────────────────────────────────
  // 3. ORDERS
  //
  // 6 条进行中（每条对应 1 名 Busy 员工）：
  //   MBS001  Alice    Parking   In Progress  A-01 Occupied  staff1(Mike)
  //   MBS002  David    Parking   In Progress  A-02 Reserved  staff2(Jenny)  ← VIP，预分配
  //   MBS003  Bob      Pick Up   In Progress  B-01 Occupied  staff3(Ray)    ← staff已确认，等客户
  //   MBS004  Sarah    Retrieval In Progress  B-02 Occupied  staff4(Wei)    ← VIP
  //   MBS005  customer2 Parking  In Progress  A-03 Reserved  staff5(Priya)
  //   MBS006  vip1     Parking   In Progress  B-03 Reserved  staff6(Tom)    ← VIP，预分配
  //
  // staff7(Amir) 和 staff8(Lin) 空闲，无 Waiting 任务（演示用）
  //
  // 7 条已完成历史订单 + 2 条已取消
  // ─────────────────────────────────────────────
  const orders = await knex('orders').insert([
    // ── 进行中 ──
    {
      order_no: 'MBS20260514001', customer_name: 'Alice Tan',   phone: '91234561', customer_id: u.customer1.id,
      is_vip: false, priority: 'Normal', plate_number: 'SBA1234X', vehicle_type: 'Toyota Camry',
      service_type: 'Parking',   check_in_time: ago(90),  expected_pickup: ago(-240),
      slot_id: slot['A-01'].id,  status: 'In Progress',
      drop_off_location: 'Main Entrance', pickup_location: 'Main Entrance',
      assigned_staff_id: u.staff1.id, staff_confirmed: false, customer_confirmed: false,
      payment_status: 'Unpaid', fee: 20, remarks: '',
    },
    {
      order_no: 'MBS20260514002', customer_name: 'David Lim',   phone: '91234563', customer_id: u.vip1.id,
      is_vip: true,  priority: 'High',   plate_number: 'SGX8888Y', vehicle_type: 'BMW 5 Series',
      service_type: 'Parking',   check_in_time: ago(60),  expected_pickup: ago(-300),
      slot_id: slot['A-02'].id,  status: 'In Progress',
      drop_off_location: 'VIP Entrance', pickup_location: 'VIP Entrance',
      assigned_staff_id: u.staff2.id, staff_confirmed: false, customer_confirmed: false,
      payment_status: 'Unpaid', fee: 20, remarks: 'VIP member',
    },
    {
      order_no: 'MBS20260514003', customer_name: 'Bob Chen',    phone: '91234562', customer_id: u.customer2.id,
      is_vip: false, priority: 'Normal', plate_number: 'SBC5678Z', vehicle_type: 'Honda Civic',
      service_type: 'Pick Up',   check_in_time: ago(180), expected_pickup: ago(10),
      slot_id: slot['B-01'].id,  status: 'In Progress',
      drop_off_location: 'Lobby A', pickup_location: 'Lobby A',
      assigned_staff_id: u.staff3.id, staff_confirmed: true, customer_confirmed: false,
      payment_status: 'Unpaid', fee: 10, remarks: '',
    },
    {
      order_no: 'MBS20260514004', customer_name: 'Sarah Wong',  phone: '91234564', customer_id: u.vip2.id,
      is_vip: true,  priority: 'High',   plate_number: 'SGP9999A', vehicle_type: 'Mercedes E-Class',
      service_type: 'Retrieval', check_in_time: ago(45),  expected_pickup: ago(-60),
      slot_id: slot['B-02'].id,  status: 'In Progress',
      drop_off_location: 'VIP Entrance', pickup_location: 'VIP Entrance',
      assigned_staff_id: u.staff4.id, staff_confirmed: false, customer_confirmed: false,
      payment_status: 'Unpaid', fee: 15, remarks: 'Retrieve laptop bag from car',
    },
    {
      order_no: 'MBS20260514005', customer_name: 'Bob Chen',    phone: '91234562', customer_id: u.customer2.id,
      is_vip: false, priority: 'Normal', plate_number: 'SBD2233B', vehicle_type: 'Nissan Altima',
      service_type: 'Parking',   check_in_time: ago(50),  expected_pickup: ago(-360),
      slot_id: slot['A-03'].id,  status: 'In Progress',
      drop_off_location: 'Lobby B', pickup_location: 'Lobby B',
      assigned_staff_id: u.staff5.id, staff_confirmed: false, customer_confirmed: false,
      payment_status: 'Unpaid', fee: 20, remarks: '',
    },
    {
      order_no: 'MBS20260514006', customer_name: 'David Lim',   phone: '91234563', customer_id: u.vip1.id,
      is_vip: true,  priority: 'High',   plate_number: 'SGX7777C', vehicle_type: 'Porsche Cayenne',
      service_type: 'Parking',   check_in_time: ago(30),  expected_pickup: ago(-480),
      slot_id: slot['B-03'].id,  status: 'In Progress',
      drop_off_location: 'VIP Entrance', pickup_location: 'VIP Entrance',
      assigned_staff_id: u.staff6.id, staff_confirmed: false, customer_confirmed: false,
      payment_status: 'Unpaid', fee: 20, remarks: 'VIP - Priority',
    },
    // ── 已完成历史订单（近 7 天）──
    {
      order_no: 'MBS20260513001', customer_name: 'Alice Tan',   phone: '91234561', customer_id: u.customer1.id,
      is_vip: false, priority: 'Normal', plate_number: 'SBA1234X', vehicle_type: 'Toyota Camry',
      service_type: 'Parking',   check_in_time: daysAgo(1, 9),  expected_pickup: daysAgo(1, 17),
      slot_id: slot['B-04'].id,  status: 'Completed',
      drop_off_location: 'Main Entrance', pickup_location: 'Main Entrance',
      assigned_staff_id: u.staff1.id, staff_confirmed: true, customer_confirmed: false,
      payment_status: 'Paid', fee: 20, remarks: '',
    },
    {
      order_no: 'MBS20260513002', customer_name: 'Sarah Wong',  phone: '91234564', customer_id: u.vip2.id,
      is_vip: true,  priority: 'High',   plate_number: 'SGP9999A', vehicle_type: 'Mercedes E-Class',
      service_type: 'Pick Up',   check_in_time: daysAgo(1, 14), expected_pickup: daysAgo(1, 16, 30),
      slot_id: null, status: 'Completed',
      drop_off_location: 'VIP Entrance', pickup_location: 'VIP Entrance',
      assigned_staff_id: u.staff2.id, staff_confirmed: true, customer_confirmed: true,
      payment_status: 'Paid', fee: 10, remarks: '',
    },
    {
      order_no: 'MBS20260512001', customer_name: 'Bob Chen',    phone: '91234562', customer_id: u.customer2.id,
      is_vip: false, priority: 'Normal', plate_number: 'SBC5678Z', vehicle_type: 'Honda Civic',
      service_type: 'Retrieval', check_in_time: daysAgo(2, 10), expected_pickup: daysAgo(2, 11),
      slot_id: slot['B-05'].id,  status: 'Completed',
      drop_off_location: 'Lobby A', pickup_location: 'Lobby A',
      assigned_staff_id: u.staff3.id, staff_confirmed: true, customer_confirmed: false,
      payment_status: 'Paid', fee: 15, remarks: '',
    },
    {
      order_no: 'MBS20260512002', customer_name: 'David Lim',   phone: '91234563', customer_id: u.vip1.id,
      is_vip: true,  priority: 'High',   plate_number: 'SGX8888Y', vehicle_type: 'BMW 5 Series',
      service_type: 'Parking',   check_in_time: daysAgo(2, 8),  expected_pickup: daysAgo(2, 20),
      slot_id: slot['A-04'].id,  status: 'Completed',
      drop_off_location: 'VIP Entrance', pickup_location: 'VIP Entrance',
      assigned_staff_id: u.staff4.id, staff_confirmed: true, customer_confirmed: false,
      payment_status: 'Paid', fee: 20, remarks: '',
    },
    {
      order_no: 'MBS20260511001', customer_name: 'Alice Tan',   phone: '91234561', customer_id: u.customer1.id,
      is_vip: false, priority: 'Normal', plate_number: 'SBA1234X', vehicle_type: 'Toyota Camry',
      service_type: 'Pick Up',   check_in_time: daysAgo(3, 13), expected_pickup: daysAgo(3, 15),
      slot_id: null, status: 'Completed',
      drop_off_location: 'Main Entrance', pickup_location: 'Main Entrance',
      assigned_staff_id: u.staff1.id, staff_confirmed: true, customer_confirmed: true,
      payment_status: 'Paid', fee: 10, remarks: '',
    },
    {
      order_no: 'MBS20260510001', customer_name: 'Sarah Wong',  phone: '91234564', customer_id: u.vip2.id,
      is_vip: true,  priority: 'High',   plate_number: 'SGP9999A', vehicle_type: 'Mercedes E-Class',
      service_type: 'Parking',   check_in_time: daysAgo(4, 9, 30), expected_pickup: daysAgo(4, 18),
      slot_id: slot['A-05'].id,  status: 'Completed',
      drop_off_location: 'VIP Entrance', pickup_location: 'VIP Entrance',
      assigned_staff_id: u.staff2.id, staff_confirmed: true, customer_confirmed: false,
      payment_status: 'Paid', fee: 20, remarks: '',
    },
    {
      order_no: 'MBS20260509001', customer_name: 'Bob Chen',    phone: '91234562', customer_id: u.customer2.id,
      is_vip: false, priority: 'Normal', plate_number: 'SBD2233B', vehicle_type: 'Nissan Altima',
      service_type: 'Parking',   check_in_time: daysAgo(5, 11), expected_pickup: daysAgo(5, 16),
      slot_id: slot['A-06'].id,  status: 'Completed',
      drop_off_location: 'Lobby B', pickup_location: 'Lobby B',
      assigned_staff_id: u.staff3.id, staff_confirmed: true, customer_confirmed: false,
      payment_status: 'Paid', fee: 20, remarks: '',
    },
    // ── 已取消 ──
    {
      order_no: 'MBS20260513003', customer_name: 'Alice Tan',   phone: '91234561', customer_id: u.customer1.id,
      is_vip: false, priority: 'Normal', plate_number: 'SBA1234X', vehicle_type: 'Toyota Camry',
      service_type: 'Parking',   check_in_time: daysAgo(1, 12), expected_pickup: daysAgo(1, 18),
      slot_id: null, status: 'Cancelled',
      drop_off_location: 'Main Entrance', pickup_location: 'Main Entrance',
      assigned_staff_id: null, staff_confirmed: false, customer_confirmed: false,
      payment_status: 'Voided', fee: 20, remarks: 'Customer changed mind',
    },
    {
      order_no: 'MBS20260512003', customer_name: 'David Lim',   phone: '91234563', customer_id: u.vip1.id,
      is_vip: true,  priority: 'High',   plate_number: 'SGX7777C', vehicle_type: 'Porsche Cayenne',
      service_type: 'Retrieval', check_in_time: daysAgo(2, 15), expected_pickup: daysAgo(2, 16),
      slot_id: null, status: 'Cancelled',
      drop_off_location: 'VIP Entrance', pickup_location: 'VIP Entrance',
      assigned_staff_id: null, staff_confirmed: false, customer_confirmed: false,
      payment_status: 'Voided', fee: 15, remarks: '',
    },
  ]).returning('*')

  const order = {}
  orders.forEach(o => { order[o.order_no] = o })

  // ─────────────────────────────────────────────
  // 4. ORDER STATUS HISTORY
  // ─────────────────────────────────────────────
  const historyRows = []
  const addH = (order_id, entries) => entries.forEach(e => historyRows.push({ order_id, ...e }))

  // 进行中订单
  addH(order['MBS20260514001'].id, [
    { status: 'Waiting',     time: ago(91),  operator_id: null,          operator_role: 'system', operator_name: 'System' },
    { status: 'In Progress', time: ago(89),  operator_id: u.staff1.id,   operator_role: 'staff',  operator_name: 'Mike Tan' },
  ])
  addH(order['MBS20260514002'].id, [
    { status: 'Waiting',     time: ago(61),  operator_id: null,          operator_role: 'system', operator_name: 'System' },
    { status: 'In Progress', time: ago(59),  operator_id: u.staff2.id,   operator_role: 'staff',  operator_name: 'Jenny Liu' },
  ])
  addH(order['MBS20260514003'].id, [
    { status: 'Waiting',     time: ago(181), operator_id: null,          operator_role: 'system', operator_name: 'System' },
    { status: 'In Progress', time: ago(179), operator_id: u.staff3.id,   operator_role: 'staff',  operator_name: 'Ray Kumar' },
  ])
  addH(order['MBS20260514004'].id, [
    { status: 'Waiting',     time: ago(46),  operator_id: null,          operator_role: 'system', operator_name: 'System' },
    { status: 'In Progress', time: ago(44),  operator_id: u.staff4.id,   operator_role: 'staff',  operator_name: 'Wei Chen' },
  ])
  addH(order['MBS20260514005'].id, [
    { status: 'Waiting',     time: ago(51),  operator_id: null,          operator_role: 'system', operator_name: 'System' },
    { status: 'In Progress', time: ago(49),  operator_id: u.staff5.id,   operator_role: 'staff',  operator_name: 'Priya Nair' },
  ])
  addH(order['MBS20260514006'].id, [
    { status: 'Waiting',     time: ago(31),  operator_id: null,          operator_role: 'system', operator_name: 'System' },
    { status: 'In Progress', time: ago(29),  operator_id: u.staff6.id,   operator_role: 'staff',  operator_name: 'Tom Lee' },
  ])

  // 历史已完成订单
  const completedMeta = [
    { no: 'MBS20260513001', waitMin: 3,  durMin: 480, staffId: u.staff1.id, staffName: 'Mike Tan',    base: daysAgo(1, 9) },
    { no: 'MBS20260513002', waitMin: 2,  durMin: 150, staffId: u.staff2.id, staffName: 'Jenny Liu',   base: daysAgo(1, 14) },
    { no: 'MBS20260512001', waitMin: 4,  durMin: 55,  staffId: u.staff3.id, staffName: 'Ray Kumar',   base: daysAgo(2, 10) },
    { no: 'MBS20260512002', waitMin: 2,  durMin: 720, staffId: u.staff4.id, staffName: 'Wei Chen',    base: daysAgo(2, 8) },
    { no: 'MBS20260511001', waitMin: 3,  durMin: 110, staffId: u.staff1.id, staffName: 'Mike Tan',    base: daysAgo(3, 13) },
    { no: 'MBS20260510001', waitMin: 5,  durMin: 510, staffId: u.staff2.id, staffName: 'Jenny Liu',   base: daysAgo(4, 9, 30) },
    { no: 'MBS20260509001', waitMin: 6,  durMin: 295, staffId: u.staff3.id, staffName: 'Ray Kumar',   base: daysAgo(5, 11) },
  ]
  for (const m of completedMeta) {
    const t0 = new Date(m.base)
    const t1 = new Date(t0.getTime() + m.waitMin * 60000)
    const t2 = new Date(t1.getTime() + m.durMin * 60000)
    addH(order[m.no].id, [
      { status: 'Waiting',     time: t0, operator_id: null,      operator_role: 'system', operator_name: 'System' },
      { status: 'In Progress', time: t1, operator_id: m.staffId, operator_role: 'staff',  operator_name: m.staffName },
      { status: 'Completed',   time: t2, operator_id: m.staffId, operator_role: 'staff',  operator_name: m.staffName },
    ])
  }

  // 已取消订单
  addH(order['MBS20260513003'].id, [
    { status: 'Waiting',   time: daysAgo(1, 12, 0), operator_id: null,        operator_role: 'system', operator_name: 'System' },
    { status: 'Cancelled', time: daysAgo(1, 12, 5), operator_id: u.admin.id,  operator_role: 'admin',  operator_name: 'Admin Manager' },
  ])
  addH(order['MBS20260512003'].id, [
    { status: 'Waiting',     time: daysAgo(2, 15, 0), operator_id: null,        operator_role: 'system', operator_name: 'System' },
    { status: 'In Progress', time: daysAgo(2, 15, 2), operator_id: u.staff1.id, operator_role: 'staff',  operator_name: 'Mike Tan' },
    { status: 'Cancelled',   time: daysAgo(2, 15, 8), operator_id: u.admin.id,  operator_role: 'admin',  operator_name: 'Admin Manager' },
  ])

  await knex('order_status_history').insert(historyRows)

  // ─────────────────────────────────────────────
  // 5. UPDATE PARKING SLOTS
  // ─────────────────────────────────────────────
  // A-01: Occupied  MBS001 (Parking In Progress, staff1)
  await knex('parking_slots').where({ code: 'A-01' }).update({
    status: 'Occupied', plate_number: 'SBA1234X', order_no: 'MBS20260514001',
    vehicle_type: 'Toyota Camry', occupied_since: ago(90),
  })
  // A-02: Reserved  MBS002 (VIP Parking In Progress, staff2，预分配)
  await knex('parking_slots').where({ code: 'A-02' }).update({
    status: 'Reserved', order_no: 'MBS20260514002',
  })
  // A-03: Reserved  MBS005 (Parking In Progress, staff5，预分配)
  await knex('parking_slots').where({ code: 'A-03' }).update({
    status: 'Reserved', order_no: 'MBS20260514005',
  })
  // B-01: Occupied  MBS003 (Pick Up In Progress, staff已确认等客户)
  await knex('parking_slots').where({ code: 'B-01' }).update({
    status: 'Occupied', plate_number: 'SBC5678Z', order_no: 'MBS20260514003',
    vehicle_type: 'Honda Civic', occupied_since: ago(180),
  })
  // B-02: Occupied  MBS004 (VIP Retrieval In Progress)
  await knex('parking_slots').where({ code: 'B-02' }).update({
    status: 'Occupied', plate_number: 'SGP9999A', order_no: 'MBS20260514004',
    vehicle_type: 'Mercedes E-Class', occupied_since: ago(45),
  })
  // B-03: Reserved  MBS006 (VIP Parking In Progress, staff6，预分配)
  await knex('parking_slots').where({ code: 'B-03' }).update({
    status: 'Reserved', order_no: 'MBS20260514006',
  })
  // B-04: Occupied  历史车辆（MBS20260513001 完成后车辆仍在场）
  await knex('parking_slots').where({ code: 'B-04' }).update({
    status: 'Occupied', plate_number: 'SBA1234X', order_no: 'MBS20260513001',
    vehicle_type: 'Toyota Camry', occupied_since: daysAgo(1, 9),
  })
  // B-06: Reserved  外部流程独立预留（与任何任务无关，演示 slot 可被外部预留）
  await knex('parking_slots').where({ code: 'B-06' }).update({
    status: 'Reserved',
  })
  // A-08: Maintenance
  await knex('parking_slots').where({ code: 'A-08' }).update({ status: 'Maintenance' })

  // Slot 汇总：总30，可用22，占用4，预留3（任务预分配）+1（外部独立）=4，维修1

  // ─────────────────────────────────────────────
  // 6. DISPATCH TASKS
  // ─────────────────────────────────────────────
  await knex('dispatch_tasks').insert([
    // MBS001 Parking In Progress - staff1 - A-01 Occupied
    {
      task_no: 'DSP20260514001', order_id: order['MBS20260514001'].id, order_no: 'MBS20260514001',
      plate_number: 'SBA1234X', is_vip: false, type: 'Parking', priority: 'Normal',
      status: 'In Progress', location: 'Main Entrance', target: 'Zone A',
      selected_slot: 'A-01', assigned_staff_id: u.staff1.id,
      staff_confirmed: false, customer_confirmed: false,
      requested_at: ago(91), updated_at: ago(89),
    },
    // MBS002 Parking In Progress - staff2 - A-02 Reserved（VIP，预分配）
    {
      task_no: 'DSP20260514002', order_id: order['MBS20260514002'].id, order_no: 'MBS20260514002',
      plate_number: 'SGX8888Y', is_vip: true, type: 'Parking', priority: 'High',
      status: 'In Progress', location: 'VIP Entrance', target: 'Zone A',
      selected_slot: 'A-02', assigned_staff_id: u.staff2.id,
      staff_confirmed: false, customer_confirmed: false,
      requested_at: ago(61), updated_at: ago(59),
    },
    // MBS003 Pick Up In Progress - staff3 - staff已确认等客户确认
    {
      task_no: 'DSP20260514003', order_id: order['MBS20260514003'].id, order_no: 'MBS20260514003',
      plate_number: 'SBC5678Z', is_vip: false, type: 'Pick Up', priority: 'Normal',
      status: 'In Progress', location: 'B-01', target: 'Lobby A',
      selected_slot: 'B-01', assigned_staff_id: u.staff3.id,
      staff_confirmed: true, customer_confirmed: false,
      requested_at: ago(181), updated_at: ago(12),
    },
    // MBS004 Retrieval In Progress - staff4 - VIP
    {
      task_no: 'DSP20260514004', order_id: order['MBS20260514004'].id, order_no: 'MBS20260514004',
      plate_number: 'SGP9999A', is_vip: true, type: 'Retrieval', priority: 'High',
      status: 'In Progress', location: 'B-02', target: 'VIP Entrance',
      selected_slot: 'B-02', assigned_staff_id: u.staff4.id,
      staff_confirmed: false, customer_confirmed: false,
      requested_at: ago(46), updated_at: ago(44),
    },
    // MBS005 Parking In Progress - staff5 - A-03 Reserved（预分配）
    {
      task_no: 'DSP20260514005', order_id: order['MBS20260514005'].id, order_no: 'MBS20260514005',
      plate_number: 'SBD2233B', is_vip: false, type: 'Parking', priority: 'Normal',
      status: 'In Progress', location: 'Lobby B', target: 'Zone A',
      selected_slot: 'A-03', assigned_staff_id: u.staff5.id,
      staff_confirmed: false, customer_confirmed: false,
      requested_at: ago(51), updated_at: ago(49),
    },
    // MBS006 Parking In Progress - staff6 - B-03 Reserved（VIP，预分配）
    {
      task_no: 'DSP20260514006', order_id: order['MBS20260514006'].id, order_no: 'MBS20260514006',
      plate_number: 'SGX7777C', is_vip: true, type: 'Parking', priority: 'High',
      status: 'In Progress', location: 'VIP Entrance', target: 'Zone B',
      selected_slot: 'B-03', assigned_staff_id: u.staff6.id,
      staff_confirmed: false, customer_confirmed: false,
      requested_at: ago(31), updated_at: ago(29),
    },
    // 历史已完成任务（各取代表）
    {
      task_no: 'DSP20260513001', order_id: order['MBS20260513001'].id, order_no: 'MBS20260513001',
      plate_number: 'SBA1234X', is_vip: false, type: 'Parking', priority: 'Normal',
      status: 'Completed', location: 'Main Entrance', target: 'Zone B',
      selected_slot: 'B-04', assigned_staff_id: u.staff1.id,
      staff_confirmed: true, customer_confirmed: false,
      requested_at: daysAgo(1, 9), updated_at: daysAgo(1, 17),
    },
    {
      task_no: 'DSP20260513002', order_id: order['MBS20260513002'].id, order_no: 'MBS20260513002',
      plate_number: 'SGP9999A', is_vip: true, type: 'Pick Up', priority: 'High',
      status: 'Completed', location: 'B-05', target: 'VIP Entrance',
      selected_slot: 'B-05', assigned_staff_id: u.staff2.id,
      staff_confirmed: true, customer_confirmed: true,
      requested_at: daysAgo(1, 14), updated_at: daysAgo(1, 16, 30),
    },
  ])

  console.log('✅ Demo seed complete')
  console.log('   Users: 13 (1 admin, 2 customer, 2 vip, 8 staff)')
  console.log('   Staff: 6 Busy (1 task each) + 2 Available (for new order demo)')
  console.log('   Slots: 30 (Available:22, Occupied:4, Reserved:4, Maintenance:1)')
  console.log('   Orders: 15 (6 In Progress, 7 Completed, 2 Cancelled)')
  console.log('   Tasks: 8 (6 In Progress, 2 Completed)')
}
