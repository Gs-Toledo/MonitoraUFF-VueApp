<template>
  <div v-if="loading">Carregando...</div>
  <div v-else-if="error">{{ error }}</div>
  <div v-else class="flex flex-column gap-4">
    <!-- Câmeras de todas as instâncias (RF03) ou de uma instância (RF04) -->
    <v-select
      v-model="selectedInstance"
      :items="instanceOptions"
      item-title="label"
      item-value="value"
      label="Servidor"
      bg-color="white"
      density="compact"
      class="max-w-xs"
    />

    <div id="monitors-div" class="flex flex-wrap gap-4 justify-center">
      <div v-for="camera in visibleCameras" :key="camera.id">
        <h2 class="text-center">
          <router-link class="monitor-anchor" :to="'/cameras/' + camera.id">{{ camera.name }}</router-link>
        </h2>
        <img width="500" height="600" :src="toBackendUrl(camera.liveUrl)" :alt="camera.name" class="monitor" />
        <p v-if="!camera.isSavingRecords" class="text-center text-sm text-gray-500">
          Esta câmera não grava no ZoneMinder.
        </p>
      </div>
      <p v-if="visibleCameras.length === 0">Nenhuma câmera encontrada.</p>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref } from 'vue'
import type { Camera } from '@/@types/Monitora'
import { MonitoraService } from '@/services/monitoraService'
import { toBackendUrl } from '@/services/api'

const cameras = ref<Camera[]>([])
const selectedInstance = ref<number | null>(null)
const loading = ref(true)
const error = ref('')

const instanceOptions = computed(() => [
  { label: 'Todos os servidores', value: null },
  ...[...new Set(cameras.value.map((c) => c.zoneminderInstanceId))]
    .sort((a, b) => a - b)
    .map((id) => ({ label: `Servidor ${id}`, value: id }))
])

const visibleCameras = computed(() =>
  selectedInstance.value === null
    ? cameras.value
    : cameras.value.filter((c) => c.zoneminderInstanceId === selectedInstance.value)
)

onMounted(async () => {
  try {
    cameras.value = await MonitoraService.getCameras()
  } catch {
    error.value = 'Erro ao carregar as câmeras.'
  } finally {
    loading.value = false
  }
})
</script>
