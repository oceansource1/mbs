export const mockDashboardSummary = {
  kpis: [
    {
      label: "Today's Orders",
      value: '128',
      extra: '+12% from yesterday',
    },
    {
      label: 'Active Vehicles',
      value: '64',
      extra: 'Currently in parking flow',
    },
    {
      label: 'Available Slots',
      value: '36',
      extra: 'Remaining parking capacity',
    },
    {
      label: 'Avg Waiting Time',
      value: '8 min',
      extra: 'Pickup & drop-off average',
    },
  ],
  orderStatusOverview: [
    { name: 'Pending Pickup', count: 12, type: 'warning' },
    { name: 'Parked', count: 38, type: 'success' },
    { name: 'Retrieval Requested', count: 9, type: 'danger' },
    { name: 'Completed Today', count: 69, type: '' },
  ],
  staffStatusOverview: [
    { name: 'Available Staff', count: 14, type: 'success' },
    { name: 'Busy Staff', count: 6, type: 'warning' },
    { name: 'Off Duty', count: 3, type: 'info' },
    { name: 'High Load Alert', count: 2, type: 'danger' },
  ],
  recentOrders: [
    {
      orderNo: 'MBS20260320001',
      customerName: 'Alex Tan',
      plateNumber: 'SBA1234X',
      vehicleType: 'BMW 5 Series',
      status: 'Pending Pickup',
      checkInTime: '2026-03-20 09:10',
    },
    {
      orderNo: 'MBS20260320002',
      customerName: 'Rachel Lim',
      plateNumber: 'SMC8899P',
      vehicleType: 'Mercedes C-Class',
      status: 'Parked',
      checkInTime: '2026-03-20 09:25',
    },
    {
      orderNo: 'MBS20260320003',
      customerName: 'Daniel Ong',
      plateNumber: 'SKD4567T',
      vehicleType: 'Tesla Model 3',
      status: 'Retrieval Requested',
      checkInTime: '2026-03-20 09:40',
    },
    {
      orderNo: 'MBS20260320004',
      customerName: 'Sophia Lee',
      plateNumber: 'SLL7788K',
      vehicleType: 'Audi A6',
      status: 'Completed',
      checkInTime: '2026-03-20 10:05',
    },
  ],
}
