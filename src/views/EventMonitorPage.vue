<template>
  <base-user-authenticated>
    <div v-if="isLoading">Carregando...</div>
    <div v-else-if="hasError" class="errorDiv">Erro na requisição, tente novamente mais tarde...</div>
    <div v-else-if="camera && recording" class="flex flex-column gap-4">
      <div class="monitor-event-div">
        <router-link class="monitor-anchor" :to="`/cameras/${id}`">Voltar</router-link>
        <h4 class="text-center">
          {{ camera.name }}: {{ formatToBrazilDate(recording.startTime) }} – {{ formatToBrazilDate(recording.endTime) }}
        </h4>
        <video controls autoplay preload="auto" class="w-full" :src="toBackendUrl(recording.videoUrl)">
          Seu navegador não é compatível com vídeo HTML5.
        </video>
        <v-btn class="mt-4" color="primary" :href="toBackendUrl(recording.downloadUrl)">Download Gravação</v-btn>
      </div>
    </div>
  </base-user-authenticated>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import BaseUserAuthenticated from '@/components/BaseUserAuthenticated.vue'
import type { Camera, Recording } from '@/@types/Monitora'
import { MonitoraService } from '@/services/monitoraService'
import { toBackendUrl } from '@/services/api'
import { formatToBrazilDate } from '@/utils/formatUtils'

const props = defineProps<{ id: string; eventId: string }>()

const camera = ref<Camera | null>(null)
const recording = ref<Recording | null>(null)
const isLoading = ref(true)
const hasError = ref(false)

onMounted(async () => {
  try {
    const cameraId = Number(props.id)
    ;[camera.value, recording.value] = await Promise.all([
      MonitoraService.getCamera(cameraId),
      MonitoraService.getRecording(cameraId, props.eventId)
    ])
  } catch (error) {
    console.error('Erro ao carregar a gravação', error)
    hasError.value = true
  } finally {
    isLoading.value = false
  }
})
</script>
