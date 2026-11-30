import { createStore } from 'vuex'
import AuthService from '@/services/authService'
import createPersistedState from 'vuex-persistedstate'

// Sessão no backend MonitoraUFF. O token é do backend, não de uma instância ZoneMinder.
const fromTokenResponse = (response) => ({
  token: response.accessToken,
  refresh_token: response.refreshToken,
  tokenTimeout: Date.now() + response.expiresIn * 1000
})

export default createStore({
  state: {
    token: null,
    refresh_token: null,
    tokenTimeout: null
  },
  mutations: {
    setToken(state, { token, tokenTimeout, refresh_token }) {
      state.token = token
      state.refresh_token = refresh_token
      state.tokenTimeout = tokenTimeout
    }
  },
  actions: {
    async login({ commit }, credentials) {
      const response = await AuthService.login(credentials)
      commit('setToken', fromTokenResponse(response))
      return response.accessToken
    },
    async refreshToken({ commit, state }) {
      try {
        const response = await AuthService.refreshToken(state.refresh_token)
        commit('setToken', fromTokenResponse(response))
        return response.accessToken
      } catch (error) {
        commit('setToken', { token: null, tokenTimeout: null, refresh_token: null })
        throw error
      }
    },
    logout({ commit }, router) {
      commit('setToken', { token: null, tokenTimeout: null, refresh_token: null })
      if (router) AuthService.logout(router)
    }
  },
  getters: {
    isAuthenticated: (state) => !!state.token && Date.now() < state.tokenTimeout,
    getToken: (state) => state.token
  },
  plugins: [
    createPersistedState({
      key: 'monitorauff_session',
      paths: ['token', 'refresh_token', 'tokenTimeout']
    })
  ]
})
