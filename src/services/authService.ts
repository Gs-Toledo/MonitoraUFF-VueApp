import axios from 'axios'
import type { Router } from 'vue-router'
import type { LoginData } from '@/@types/LoginData'
import type { TokenResponse } from '@/@types/Monitora'
import { apiBaseUrl } from '@/services/api'

// Cliente sem interceptors, para que login e renovação não disparem renovação.
const authApi = axios.create({ baseURL: apiBaseUrl })

/** Autenticação no backend MonitoraUFF. A interface não conhece as instâncias ZoneMinder. */
class AuthService {
  static async login(loginData: LoginData): Promise<TokenResponse> {
    const response = await authApi.post<TokenResponse>('/auth/login', {
      userName: loginData.user,
      password: loginData.pass
    })
    return response.data
  }

  static async refreshToken(refreshToken: string): Promise<TokenResponse> {
    const response = await authApi.post<TokenResponse>('/auth/refresh', { refreshToken })
    return response.data
  }

  static logout(router: Router) {
    router.push('/login')
  }
}

export default AuthService
