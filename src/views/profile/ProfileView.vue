<template>
  <div class="profile-page">
    <div class="page-header">
      <div>
        <h2 class="page-title">Profile</h2>
        <p class="page-subtitle">Manage your account information</p>
      </div>
    </div>

    <el-row :gutter="20">
      <el-col :span="8">
        <el-card v-loading="loading" shadow="never" class="profile-card">
          <div class="profile-avatar">{{ initials }}</div>
          <div class="profile-name">{{ form.displayName || form.username }}</div>
          <div class="profile-role">{{ form.roleName }}</div>
          <el-tag :type="form.status === 'Active' || form.status === 'On Duty' ? 'success' : 'info'">
            {{ form.status }}
          </el-tag>
        </el-card>
      </el-col>

      <el-col :span="16">
        <el-card shadow="never" class="form-card">
          <template #header>
            <div class="card-header">Account Information</div>
          </template>

          <el-form
            ref="formRef"
            v-loading="loading"
            :model="form"
            label-position="top"
            class="profile-form"
          >
            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="Username">
                  <el-input v-model="form.username" disabled />
                </el-form-item>
              </el-col>

              <el-col :span="12">
                <el-form-item label="Role">
                  <el-input v-model="form.roleName" disabled />
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="Display Name">
                  <el-input v-model="form.displayName" placeholder="Display name" />
                </el-form-item>
              </el-col>

              <el-col :span="12">
                <el-form-item label="Department">
                  <el-input v-model="form.department" disabled />
                </el-form-item>
              </el-col>
            </el-row>

            <el-row :gutter="20">
              <el-col :span="12">
                <el-form-item label="Phone">
                  <el-input v-model="form.phone" placeholder="Phone number" />
                </el-form-item>
              </el-col>

              <el-col :span="12">
                <el-form-item label="Email">
                  <el-input v-model="form.email" placeholder="Email" />
                </el-form-item>
              </el-col>
            </el-row>

            <div class="form-actions">
              <el-button @click="loadProfile">Reset</el-button>
              <el-button type="primary" :loading="saving" @click="handleSave">
                Save
              </el-button>
            </div>
          </el-form>
        </el-card>
      </el-col>
    </el-row>
  </div>
</template>

<script setup>
import { computed, onMounted, reactive, ref } from 'vue'
import { ElMessage } from 'element-plus'
import { fetchCurrentUser, updateCurrentUser } from '../../api/users'
import { useAuthStore } from '../../stores/auth'

const authStore = useAuthStore()
const loading = ref(false)
const saving = ref(false)

const form = reactive({
  username: '',
  displayName: '',
  role: '',
  roleName: '',
  email: '',
  phone: '',
  department: '',
  status: '',
})

const initials = computed(() => {
  const name = form.displayName || form.username || 'U'

  return name
    .split(' ')
    .map((item) => item[0])
    .join('')
    .slice(0, 2)
    .toUpperCase()
})

const loadProfile = async () => {
  loading.value = true

  try {
    const result = await fetchCurrentUser()

    Object.assign(form, result)
  } catch (error) {
    ElMessage.error(error.message || 'Failed to load profile')
  } finally {
    loading.value = false
  }
}

const handleSave = async () => {
  saving.value = true

  try {
    const result = await updateCurrentUser({
      displayName: form.displayName,
      phone: form.phone,
      email: form.email,
    })

    Object.assign(form, result)
    authStore.setUserInfo({
      ...authStore.userInfo,
      username: result.username,
      displayName: result.displayName,
      role: result.role,
    })
    ElMessage.success('Profile updated')
  } catch (error) {
    ElMessage.error(error.message || 'Failed to update profile')
  } finally {
    saving.value = false
  }
}

onMounted(() => {
  loadProfile()
})
</script>

<style scoped>
.profile-page {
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

.profile-card,
.form-card {
  border-radius: 12px;
}

.profile-card {
  min-height: 320px;
  text-align: center;
}

.profile-avatar {
  width: 86px;
  height: 86px;
  margin: 18px auto 20px;
  border-radius: 50%;
  background: #1f2d3d;
  color: #ffffff;
  font-size: 30px;
  font-weight: 700;
  line-height: 86px;
}

.profile-name {
  color: #1f2d3d;
  font-size: 20px;
  font-weight: 700;
}

.profile-role {
  margin: 8px 0 16px;
  color: #666;
  font-size: 14px;
}

.card-header {
  font-size: 16px;
  font-weight: 600;
  color: #1f2d3d;
}

.profile-form {
  max-width: 760px;
}

.form-actions {
  display: flex;
  justify-content: flex-end;
  gap: 12px;
}
</style>
