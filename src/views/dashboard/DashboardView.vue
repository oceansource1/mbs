<template>
  <div class="dashboard-page">
    <div class="page-header">
      <div>
        <h2 class="page-title">Dashboard</h2>
        <p class="page-subtitle">Welcome back to MBS Valet Parking Management System</p>
      </div>
    </div>

    <el-row :gutter="20" class="kpi-row">
      <el-col :span="6">
        <el-card shadow="hover" class="kpi-card">
          <div class="kpi-label">Today's Orders</div>
          <div class="kpi-value">128</div>
          <div class="kpi-extra">+12% from yesterday</div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card shadow="hover" class="kpi-card">
          <div class="kpi-label">Active Vehicles</div>
          <div class="kpi-value">64</div>
          <div class="kpi-extra">Currently in parking flow</div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card shadow="hover" class="kpi-card">
          <div class="kpi-label">Available Slots</div>
          <div class="kpi-value">36</div>
          <div class="kpi-extra">Remaining parking capacity</div>
        </el-card>
      </el-col>

      <el-col :span="6">
        <el-card shadow="hover" class="kpi-card">
          <div class="kpi-label">Avg Waiting Time</div>
          <div class="kpi-value">8 min</div>
          <div class="kpi-extra">Pickup & drop-off average</div>
        </el-card>
      </el-col>
    </el-row>

    <el-row :gutter="20" class="panel-row">
      <el-col :span="12">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="card-header">Order Status Overview</div>
          </template>

          <div class="status-list">
            <div class="status-item">
              <span class="status-name">Pending Pickup</span>
              <el-tag type="warning">12</el-tag>
            </div>
            <div class="status-item">
              <span class="status-name">Parked</span>
              <el-tag type="success">38</el-tag>
            </div>
            <div class="status-item">
              <span class="status-name">Retrieval Requested</span>
              <el-tag type="danger">9</el-tag>
            </div>
            <div class="status-item">
              <span class="status-name">Completed Today</span>
              <el-tag>69</el-tag>
            </div>
          </div>
        </el-card>
      </el-col>

      <el-col :span="12">
        <el-card shadow="never" class="panel-card">
          <template #header>
            <div class="card-header">Staff Status Overview</div>
          </template>

          <div class="status-list">
            <div class="status-item">
              <span class="status-name">Available Staff</span>
              <el-tag type="success">14</el-tag>
            </div>
            <div class="status-item">
              <span class="status-name">Busy Staff</span>
              <el-tag type="warning">6</el-tag>
            </div>
            <div class="status-item">
              <span class="status-name">Off Duty</span>
              <el-tag type="info">3</el-tag>
            </div>
            <div class="status-item">
              <span class="status-name">High Load Alert</span>
              <el-tag type="danger">2</el-tag>
            </div>
          </div>
        </el-card>
      </el-col>
    </el-row>

    <el-card shadow="never" class="table-card">
      <template #header>
        <div class="card-header">Recent Orders</div>
      </template>

      <el-table :data="recentOrders" style="width: 100%">
        <el-table-column prop="orderNo" label="Order No" width="180" />
        <el-table-column prop="customerName" label="Customer" width="140" />
        <el-table-column prop="plateNumber" label="Plate Number" width="140" />
        <el-table-column prop="vehicleType" label="Vehicle Type" width="140" />
        <el-table-column prop="status" label="Status" width="180">
          <template #default="scope">
            <el-tag :type="getStatusTagType(scope.row.status)">
              {{ scope.row.status }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="checkInTime" label="Check-in Time" />
      </el-table>
    </el-card>
  </div>
</template>

<script setup>
const recentOrders = [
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
]

const getStatusTagType = (status) => {
  const statusMap = {
    'Pending Pickup': 'warning',
    Parked: 'success',
    'Retrieval Requested': 'danger',
    Completed: '',
  }
  return statusMap[status] || 'info'
}
</script>

<style scoped>
.dashboard-page {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.page-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.page-title {
  margin: 0;
  font-size: 28px;
  font-weight: 700;
  color: #1f2d3d;
}

.page-subtitle {
  margin: 8px 0 0;
  color: #666;
  font-size: 14px;
}

.kpi-row,
.panel-row {
  width: 100%;
}

.kpi-card {
  border-radius: 12px;
}

.kpi-label {
  font-size: 14px;
  color: #888;
  margin-bottom: 12px;
}

.kpi-value {
  font-size: 32px;
  font-weight: 700;
  color: #1f2d3d;
  margin-bottom: 8px;
}

.kpi-extra {
  font-size: 13px;
  color: #999;
}

.panel-card,
.table-card {
  border-radius: 12px;
}

.card-header {
  font-size: 16px;
  font-weight: 600;
  color: #1f2d3d;
}

.status-list {
  display: flex;
  flex-direction: column;
  gap: 16px;
}

.status-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.status-name {
  color: #333;
  font-size: 14px;
}
</style>