<template>
  <div class="steps">
    <template v-for="(step, i) in steps" :key="step">
      <div
        class="step"
        :class="{
          active: i + 1 === current,
          done:   i + 1 < current,
        }"
      >
        <span class="step-num">
          <svg v-if="i + 1 < current" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"/></svg>
          <template v-else>{{ i + 1 }}</template>
        </span>
        {{ step }}
      </div>
      <div v-if="i < steps.length - 1" class="step-line" :class="{ done: i + 1 < current }" />
    </template>
  </div>
</template>

<script setup>
defineProps({
  steps:   { type: Array, required: true },
  current: { type: Number, default: 1 },
});
</script>

<style scoped>
.steps {
  display: flex;
  align-items: center;
  margin-bottom: 32px;
  gap: 0;
}
.step {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  color: var(--text-dim);
  white-space: nowrap;
  transition: color .25s;
}
.step-num {
  width: 24px; height: 24px;
  border-radius: 50%;
  background: var(--surface2);
  border: 2px solid var(--border);
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 11px;
  font-weight: 700;
  flex-shrink: 0;
  transition: all .25s;
}
.step.active { color: var(--primary-light); }
.step.active .step-num { background: var(--primary); border-color: var(--primary); color: #fff; }
.step.done   { color: var(--success); }
.step.done .step-num   { background: var(--success); border-color: var(--success); color: #fff; }
.step-line {
  flex: 1;
  height: 2px;
  background: var(--border);
  margin: 0 8px;
  min-width: 16px;
  transition: background .25s;
}
.step-line.done { background: var(--success); }
</style>
