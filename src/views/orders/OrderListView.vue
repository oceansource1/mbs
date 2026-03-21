<template>
  <div class="order-list-page">
    <div class="page-header">
      <div>
        <h2 class="page-title">Order List</h2>
        <p class="page-subtitle">Manage valet parking orders and monitor current order status</p>
      </div>

      <el-button type="primary" @click="goToCreateOrder">
        Create Order
      </el-button>
    </div>

    <el-card shadow="never" class="filter-card">
      <el-form :inline="true" :model="filters" class="filter-form">
        <el-form-item label="Keyword">
          <el-input
            v-model="filters.keyword"
            placeholder="Customer / Plate / Order No"
            clearable
            style="width: 220px"
          />
        </el-form-item>

        <el-form-item label="Status">
          <el-select
            v-model="filters.status"
            placeholder="Select status"
            clearable
            style="width: 180px"
          >
            <el-option label="Pending Pickup" value="Pending Pickup" />
            <el-option label="Parked" value="Parked" />
            <el-option label="Retrieval Requested" value="Retrieval Requested" />
            <el-option label="Completed" value="Completed" />
            <el-option label="Cancelled" value="Cancelled" />
          </el-select>
        </el-form-item>

        <el-form-item label="Date Range">
          <el-date-picker
            v-model="filters.dateRange"
            type="daterange"
            range-separator="To"
            start-placeholder="Start date"
            end-placeholder="End date"
            style="width: 260px"
          />
        </el-form-item>

        <el-form-item>
          <el-button type="primary" @click="handleSearch">Search</el-button>
          <el-button @click="handleReset">Reset</el-button>
        </el-form-item>
      </el-form>
    </el-card>

    <el-card shadow="never" class="table-card">
      <el-table :data="filteredOrders" style="width: 100%">
        <el-table-column prop="orderNo" label="Order No" width="180" />
        <el-table-column prop="customerName" label="Customer" width="140" />
        <el-table-column prop="phone" label="Phone" width="150" />
        <el-table-column prop="plateNumber" label="Plate Number" width="140" />
        <el-table-column prop="vehicleType" label="Vehicle Type" width="170" />
        <el-table-column prop="checkInTime" label="Check-in Time" width="180" />
        <el-table-column prop="slot" label="Parking Slot" width="120" />

        <el-table-column prop="status" label="Status" width="180">
          <template #default="scope">
            <el-tag :type="getStatusTagType(scope.row.status)">
              {{ scope.row.status }}
            </el-tag>
          </template>
        </el-table-column>

        <el-table-column label="Actions" min-width="150">
          <template #default="scope">
            <el-button type="primary" link @click="viewDetail(scope.row.id)">
              View Detail
            </el-button>
          </template>
        </el-table-column>
      </el-table>

      <div class="pagination-wrapper">
        <el-pagination
          background
          layout="prev, pager, next"
          :total="filteredOrders.length"
          :page-size="5"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { computed, reactive } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'

const router = useRouter()

const filters = reactive({
  keyword: '',
  status: '',
  dateRange: [],
})

const orderList = [
  {
    id: 1,
    orderNo: 'MBS20260320001',
    customerName: 'Alex Tan',
    phone: '91234567',
    plateNumber: 'SBA1234X',
    vehicleType: 'BMW 5 Series',
    checkInTime: '2026-03-20 09:10',
    slot: 'A-12',
    status: 'Pending Pickup',
  },
  {
    id: 2,
    orderNo: 'MBS20260320002',
    customerName: 'Rachel Lim',
    phone: '92345678',
    plateNumber: 'SMC8899P',
    vehicleType: 'Mercedes C-Class',
    checkInTime: '2026-03-20 09:25',
    slot: 'B-08',
    status: 'Parked',
  },
  {
    id: 3,
    orderNo: 'MBS20260320003',
    customerName: 'Daniel Ong',
    phone: '93456789',
    plateNumber: 'SKD4567T',
    vehicleType: 'Tesla Model 3',
    checkInTime: '2026-03-20 09:40',
    slot: 'C-03',
    status: 'Retrieval Requested',
  },
  {
    id: 4,
    orderNo: 'MBS20260320004',
    customerName: 'Sophia Lee',
    phone: '94567890',
    plateNumber: 'SLL7788K',
    vehicleType: 'Audi A6',
    checkInTime: '2026-03-20 10:05',
    slot: 'A-05',
    status: 'Completed',
  },
  {
    id: 5,
    orderNo: 'MBS20260320005',
    customerName: 'Ethan Goh',
    phone: '95678901',
    plateNumber: 'SMM4321R',
    vehicleType: 'Lexus RX',
    checkInTime: '2026-03-20 10:18',
    slot: 'B-11',
    status: 'Cancelled',
  },
]

const filteredOrders = computed(() => {
  return orderList.filter((order) => {
    const keyword = filters.keyword.trim().toLowerCase()
    const matchKeyword =
      !keyword ||
      order.customerName.toLowerCase().includes(keyword) ||
      order.plateNumber.toLowerCase().includes(keyword) ||
      order.orderNo.toLowerCase().includes(keyword)

    const matchStatus = !filters.status || order.status === filters.status

    return matchKeyword && matchStatus
  })
})

const getStatusTagType = (status) => {
  const statusMap = {
    'Pending Pickup': 'warning',
    Parked: 'success',
    'Retrieval Requested': 'danger',
    Completed: '',
    Cancelled: 'info',
  }
  return statusMap[status] || 'info'
}

const handleSearch = () => {
  ElMessage.success('Filter applied')
}

const handleReset = () => {
  filters.keyword = ''
  filters.status = ''
  filters.dateRange = []
  ElMessage.success('Filters reset')
}

const goToCreateOrder = () => {
  router.push('/orders/create')
}

const viewDetail = (id) => {
  router.push(`/orders/${id}`)
}
</script>

<style scoped>
.order-list-page {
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

.filter-card,
.table-card {
  border-radius: 12px;
}

.filter-form {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 0;
}

.pagination-wrapper {
  display: flex;
  justify-content: flex-end;
  margin-top: 20px;
}
</style>