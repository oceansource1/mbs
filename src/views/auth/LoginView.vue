<template>
  <div class="login-page">
    <div class="login-box">
      <h2 class="title">MBS Valet Parking System</h2>
      <p class="subtitle">Sign in to continue</p>

      <el-form
        ref="loginFormRef"
        :model="loginForm"
        :rules="rules"
        label-position="top"
        class="login-form"
      >
        <el-form-item label="Username" prop="username">
          <el-input v-model="loginForm.username" placeholder="Enter username" />
        </el-form-item>

        <el-form-item label="Password" prop="password">
          <el-input
            v-model="loginForm.password"
            type="password"
            placeholder="Enter password"
            show-password
          />
        </el-form-item>

        <el-form-item label="Demo Role" prop="role">
          <el-select v-model="loginForm.role" placeholder="Select role">
            <el-option label="Administrator" value="admin" />
            <el-option label="Customer" value="customer" />
            <el-option label="VIP Customer" value="vip" />
            <el-option label="Staff" value="staff" />
          </el-select>
        </el-form-item>

        <el-form-item>
          <el-button
            type="primary"
            class="login-btn"
            :loading="loginLoading"
            @click="handleLogin"
          >
            Login
          </el-button>
        </el-form-item>
      </el-form>
    </div>
  </div>
</template>

<script setup>
import { reactive, ref } from 'vue'
import { useRouter } from 'vue-router'
import { ElMessage } from 'element-plus'
import { useAuthStore } from '../../stores/auth'

const router = useRouter()
const authStore = useAuthStore()
const loginFormRef = ref()
const loginLoading = ref(false)

const loginForm = reactive({
  username: '',
  password: '',
  role: 'admin',
})

const rules = {
  username: [
    { required: true, message: 'Please enter username', trigger: 'blur' },
  ],
  password: [
    { required: true, message: 'Please enter password', trigger: 'blur' },
  ],
  role: [
    { required: true, message: 'Please select role', trigger: 'change' },
  ],
}

const handleLogin = () => {
  loginFormRef.value.validate(async (valid) => {
    if (!valid) return

    loginLoading.value = true

    try {
      await authStore.login(loginForm)
      ElMessage.success('Login successful')
      router.push(authStore.homePath)
    } catch (error) {
      ElMessage.error(error.message || 'Login failed')
    } finally {
      loginLoading.value = false
    }
  })
}
</script>

<style scoped>
.login-page {
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: linear-gradient(135deg, #0f2027, #203a43, #2c5364);
}

.login-box {
  width: 420px;
  padding: 40px;
  background: #ffffff;
  border-radius: 16px;
  box-shadow: 0 10px 30px rgba(0, 0, 0, 0.15);
}

.title {
  margin: 0 0 10px;
  text-align: center;
  font-size: 28px;
  font-weight: 700;
  color: #1f2d3d;
}

.subtitle {
  margin: 0 0 30px;
  text-align: center;
  color: #666;
}

.login-form {
  margin-top: 10px;
}

.login-btn {
  width: 100%;
}
</style>
