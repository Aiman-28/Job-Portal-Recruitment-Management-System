<script setup>
/** Simple flat drawings for the two sign-up sides. Swap for your own images if you have them. */
defineProps({ role: { type: String, required: true } }) // employer | candidate
</script>

<template>
  <svg class="figure" viewBox="0 0 140 230" aria-hidden="true">
    <ellipse cx="70" cy="218" rx="50" ry="6" fill="#0b2a6b" opacity=".16" />

    <!-- Recruiter: waving, clipboard in hand -->
    <g v-if="role === 'employer'">
      <path d="M52 128h17l-3 82H54zM71 128h17l-2 82H74z" fill="#1c2033" />
      <path d="M52 208h15v8H46q0-6 6-8zM74 208h14q6 2 6 8H73z" fill="#0e1020" />
      <path d="M50 72q20-10 40 0l3 60H47z" fill="#14245c" />
      <path d="M62 68l8 24 8-24z" fill="#fff" />
      <g class="wave">
        <path d="M86 76q15 2 22-10l9-24-10-4-10 22-14 5z" fill="#14245c" />
        <circle cx="113" cy="35" r="7" fill="#f2c4a5" />
      </g>
      <path d="M53 76q-12 6-12 24l3 22 17 4 2-10-11-4v-20z" fill="#1b2f73" />
      <rect x="56" y="102" width="24" height="32" rx="3" fill="#fff" transform="rotate(-7 68 118)" />
      <path d="M62 112l13-2M63 118l13-2M64 124l9-1" stroke="#9db4ee" stroke-width="2.4" stroke-linecap="round" />
      <circle cx="59" cy="124" r="6" fill="#f2c4a5" />
      <rect x="65" y="56" width="10" height="14" rx="4" fill="#e8b393" />
      <circle cx="70" cy="43" r="17" fill="#f2c4a5" />
      <path d="M53 43q-3-22 17-22t18 18q-9 1-17-8-6 9-18 12z" fill="#241a17" />
    </g>

    <!-- Job seeker: short hair, backpack, laptop -->
    <g v-else>
      <rect x="36" y="80" width="22" height="48" rx="10" fill="#2563eb" />
      <path d="M55 126h30l-1 84H72l-2-60-3 60H55z" fill="#14245c" />
      <path d="M55 208h13v8H50q0-6 5-8zM72 208h12q6 2 6 8H72z" fill="#0e1020" />
      <path d="M52 76q18-11 36 0l-2 54H54z" fill="#fff" />
      <path d="M56 76l5 34" stroke="#0f57d9" stroke-width="5" stroke-linecap="round" />
      <path d="M85 77q12 8 12 28l-4 20-9-2 2-20-6-13z" fill="#eef5ff" />
      <rect x="62" y="106" width="40" height="27" rx="3" fill="#2f3b66" transform="rotate(-8 82 120)" />
      <circle cx="84" cy="119" r="3" fill="#fff" />
      <circle cx="92" cy="127" r="6" fill="#e9ae8c" />
      <path d="M49 52q-4-32 21-32t22 32l-4 14H53z" fill="#3a2320" />
      <rect x="65" y="56" width="10" height="15" rx="4" fill="#dc9d7c" />
      <circle cx="70" cy="45" r="16" fill="#e9ae8c" />
      <path d="M54 44q0-20 17-20t16 21q-12-2-19-12-4 8-14 11z" fill="#3a2320" />
    </g>
  </svg>
</template>

<style scoped>
.figure { display: block; width: auto; height: clamp(130px, 34vh, 250px); margin: 0 auto; }
.wave { transform-origin: 90px 80px; animation: hello 3.4s ease-in-out infinite; }
@keyframes hello { 0%, 55%, 100% { transform: rotate(0); } 65%, 85% { transform: rotate(9deg); } 75%, 95% { transform: rotate(-3deg); } }
</style>
