<template>
  <base-user-authenticated>
    <div v-if="isLoading && !camera">Carregando...</div>
    <div v-else-if="!camera">Câmera não encontrada.</div>
    <div v-else class="flex flex-column gap-4">
      <div class="monitor-div items-center flex flex-column">
        <h4 class="text-center">{{ camera.name }}</h4>
        <img width="500" height="600" :src="toBackendUrl(camera.liveUrl)" :alt="camera.name" class="monitor" />
      </div>

      <div class="filter-section mb-4">
        <div class="flex gap-1">
          <v-text-field label="Data de Início" v-model="filter.startDate" bg-color="white" type="datetime-local" />
          <v-text-field label="Data de Fim" v-model="filter.endDate" bg-color="white" type="datetime-local" />
        </div>
        <div class="flex justify-between">
          <v-btn color="grey" @click="resetFilter">Últimas 24 horas</v-btn>
          <v-btn color="primary" :disabled="isLoading" @click="loadRecordings">Aplicar Filtro</v-btn>
        </div>
      </div>

      <v-alert v-if="!camera.isSavingRecords" type="info" density="compact">
        Esta câmera não está configurada para gravar no ZoneMinder; períodos vazios não indicam ausência de
        atividade.
      </v-alert>
      <v-alert v-if="!instanceReachable" type="warning" density="compact">
        O servidor desta câmera não respondeu. A lista mostra apenas as gravações já catalogadas.
      </v-alert>

      <v-card class="mt-4 !bg-[#215CAA]" id="lista-eventos">
        <v-card-title>Histórico de Gravações</v-card-title>
        <v-list v-if="recordings.length > 0">
          <v-list-item
            v-for="recording in recordings"
            :key="recording.eventId"
            class="event-list-item mb-2"
            @click="selectRecording(recording)"
          >
            <v-list-item-title>Gravação {{ recording.eventId }}</v-list-item-title>
            <v-list-item-subtitle>{{ formatToBrazilDate(recording.startTime) }}</v-list-item-subtitle>
          </v-list-item>
        </v-list>
        <p class="ps-4" v-else>Nenhuma gravação encontrada...</p>
      </v-card>

      <v-dialog id="evento-modal" v-model="dialog" max-width="600px">
        <v-card v-if="selected">
          <v-card-title>Detalhes da Gravação</v-card-title>
          <v-card-text>
            <p><strong>Início:</strong> {{ formatToBrazilDate(selected.startTime) }}</p>
            <p><strong>Fim:</strong> {{ formatToBrazilDate(selected.endTime) }}</p>
            <p><strong>Duração:</strong> {{ Math.round(selected.lengthSeconds) }} segundos</p>
            <p>
              <router-link class="monitor-anchor mt-2 mb-2" :to="`/cameras/${id}/gravacao/${selected.eventId}`">
                Ver Gravação
              </router-link>
            </p>
            <v-btn color="primary" :href="toBackendUrl(selected.downloadUrl)">Download Gravação</v-btn>
          </v-card-text>
          <v-card-actions>
            <v-btn @click="dialog = false">Fechar</v-btn>
          </v-card-actions>
        </v-card>
      </v-dialog>
    </div>
  </base-user-authenticated>
</template>

<script setup lang="ts">
import { onMounted, ref } from 'vue'
import { format, subDays } from 'date-fns'
import BaseUserAuthenticated from '@/components/BaseUserAuthenticated.vue'
import type { Camera, Recording } from '@/@types/Monitora'
import { MonitoraService } from '@/services/monitoraService'
import { toBackendUrl } from '@/services/api'
import { formatToBrazilDate } from '@/utils/formatUtils'

const props = defineProps<{ id: string }>()

const toInput = (date: Date) => format(date, "yyyy-MM-dd'T'HH:mm")

const camera = ref<Camera | null>(null)
const recordings = ref<Recording[]>([])
const instanceReachable = ref(true)
const selected = ref<Recording | null>(null)
const filter = ref({ startDate: '', endDate: '' })
const isLoading = ref(true)
const dialog = ref(false)

function resetFilter() {
  const now = new Date()
  filter.value = { startDate: toInput(subDays(now, 1)), endDate: toInput(now) }
  loadRecordings()
}

async function loadRecordings() {
  if (!camera.value || !filter.value.startDate || !filter.value.endDate) return
  try {
    isLoading.value = true
    const response = await MonitoraService.getRecordings(
      camera.value,
      new Date(filter.value.startDate),
      new Date(filter.value.endDate)
    )
    recordings.value = response.recordings
    instanceReachable.value = response.instanceReachable
  } catch (error) {
    console.error('Erro ao buscar gravações:', error)
  } finally {
    isLoading.value = false
  }
}

function selectRecording(recording: Recording) {
  selected.value = recording
  dialog.value = true
}

onMounted(async () => {
  try {
    camera.value = await MonitoraService.getCamera(Number(props.id))
    resetFilter()
  } catch (error) {
    console.error('Erro ao buscar a câmera', error)
    isLoading.value = false
  }
})
</script>
