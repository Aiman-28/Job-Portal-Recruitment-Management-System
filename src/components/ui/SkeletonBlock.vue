<script setup>
defineProps({
  variant: { type: String, default: 'list' }, // list | cards | table | detail | stats
  count: { type: Number, default: 4 },
})
</script>

<template>
  <div aria-busy="true" aria-label="Loading">
    <div v-if="variant === 'stats'" class="grid grid-4">
      <div v-for="i in count" :key="i" class="card card-body"><div class="skeleton" style="height: 14px; width: 50%" /><div class="skeleton mt-3" style="height: 28px; width: 40%" /></div>
    </div>
    <div v-else-if="variant === 'cards'" class="grid grid-3">
      <div v-for="i in count" :key="i" class="card card-body">
        <div class="row"><div class="skeleton" style="width: 48px; height: 48px; border-radius: 12px" /><div class="grow"><div class="skeleton" style="height: 14px; width: 70%" /><div class="skeleton mt-2" style="height: 12px; width: 45%" /></div></div>
        <div class="skeleton mt-3" style="height: 12px" /><div class="skeleton mt-2" style="height: 12px; width: 80%" />
      </div>
    </div>
    <div v-else-if="variant === 'table'" class="card">
      <div v-for="i in count" :key="i" class="row" style="padding: 16px 20px; border-bottom: 1px solid var(--border)">
        <div class="skeleton" style="width: 36px; height: 36px; border-radius: 50%" />
        <div class="grow"><div class="skeleton" style="height: 13px; width: 40%" /><div class="skeleton mt-2" style="height: 11px; width: 25%" /></div>
        <div class="skeleton" style="height: 24px; width: 80px; border-radius: 99px" />
      </div>
    </div>
    <div v-else-if="variant === 'detail'" class="card card-body">
      <div class="skeleton" style="height: 26px; width: 55%" /><div class="skeleton mt-2" style="height: 14px; width: 35%" />
      <div v-for="i in count" :key="i" class="skeleton mt-3" :style="{ height: '12px', width: `${95 - i * 7}%` }" />
    </div>
    <div v-else class="stack" style="--gap: 12px">
      <div v-for="i in count" :key="i" class="card card-body">
        <div class="row"><div class="skeleton" style="width: 48px; height: 48px; border-radius: 12px" /><div class="grow"><div class="skeleton" style="height: 15px; width: 45%" /><div class="skeleton mt-2" style="height: 12px; width: 30%" /></div></div>
        <div class="row mt-3"><div class="skeleton" style="height: 22px; width: 90px; border-radius: 99px" /><div class="skeleton" style="height: 22px; width: 120px; border-radius: 99px" /></div>
      </div>
    </div>
  </div>
</template>
