<script setup lang="ts">
/** The publication status the API computes, as a colored badge. */
import { computed } from 'vue'

const props = defineProps<{ status: string }>()

const color = computed(() => ({ live: 'success', scheduled: 'info', expired: 'warning' } as const)[props.status] ?? 'neutral')
</script>

<template>
    <UBadge :color="color" variant="subtle" class="capitalize">{{ status }}</UBadge>
</template>
