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
            <el-option label="Waiting" value="Waiting" />
            <el-option label="In Progress" value="In Progress" />
            <el-option label="Completed" value="Completed" />
            <el-option label="Cancelled" value="Cancelled" />
          </el-select>
        </el-form-item>

        <el-form-item label="Priority">
          <el-select
            v-model="filters.priority"
            placeholder="Select priority"
            clearable
            style="width: 160px"
          >
            <el-option label="High" value="High" />
            <el-option label="Normal" value="Normal" />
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
      <el-table v-loading="loading" :data="orders" style="width: 100%">
        <el-table-column prop="orderNo" label="Order No" width="180" />
        <el-table-column prop="customerName" label="Customer" width="140" />
        <el-table-column prop="isVip" label="VIP" width="100">
          <template #default="scope">
            <el-tag :type="scope.row.isVip ? 'danger' : 'info'">
              {{ scope.row.isVip ? 'VIP' : 'Normal' }}
            </el-tag>
          </template>
        </el-table-column>
        <el-table-column prop="priority" label="Priority" width="110">
          <template #default="scope">
            <el-tag :type="scope.row.priority === 'High' ? 'danger' : 'info'">
              {{ scope.row.priority }}
            </el-tag>
          </template>
        </el-table-column>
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
          :current-page="pagination.page"
          :page-size="pagination.pageSize"
          :total="pagination.total"
          @current-change="handlePageChange"
        />
      </div>
    </el-card>
  </div>
</template>

<script setup>
import { onMounted, reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { fetchOrders } from '../../api/orders'

const router = useRouter()
const loading = ref(false)
const orders = ref([])

const filters = reactive({
  keyword: '',
  status: '',
  priority: '',
  dateRange: [],
})

const pagination = reactive({
  page: 1,
  pageSize: 5,
  total: 0,
})

const getStatusTagType = (status) => {
  const statusMap = {
    Waiting: 'warning',
    'In Progress': 'primary',
    Completed: 'success',
    Cancelled: 'info',
  }
  return statusMap[status] || 'info'
}

const formatDate = (value) => {
  if (!value) return ''

  const date = value instanceof Date ? value : new Date(value)
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')

  return `${date.getFullYear()}-${month}-${day}`
}

const getSearchParams = () => {
  const [startDate, endDate] = Array.isArray(filters.dateRange)
    ? filters.dateRange
    : []

  return {
    keyword: filters.keyword.trim(),
    status: filters.status,
    priority: filters.priority,
    startDate: formatDate(startDate),
    endDate: formatDate(endDate),
    page: pagination.page,
    pageSize: pagination.pageSize,
  }
}

const loadOrders = async () => {
  loading.value = true

  try {
    const result = await fetchOrders(getSearchParams())

    orders.value = result.list
    pagination.total = result.total
  } catch (error) {
    ElMessage.error(error.message || 'Failed to load orders')
  } finally {
    loading.value = false
  }
}

const handleSearch = () => {
  pagination.page = 1
  loadOrders()
}

const handleReset = () => {
  filters.keyword = ''
  filters.status = ''
  filters.priority = ''
  filters.dateRange = []
  pagination.page = 1
  loadOrders()
}

const handlePageChange = (page) => {
  pagination.page = page
  loadOrders()
}

const goToCreateOrder = () => {
  router.push('/orders/create')
}

const viewDetail = (id) => {
  router.push(`/orders/${id}`)
}

onMounted(() => {
  loadOrders()
})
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
