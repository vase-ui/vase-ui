<script setup lang="ts">
import { DatePicker, type CalendarValue } from '@vuetify/v0';
import { shallowRef } from 'vue';
import '../../../behavior/style.css';

const locale = new URLSearchParams(location.search).get('locale') ?? 'en-US';
const value = shallowRef<CalendarValue>('2026-01-31');
</script>

<template>
  <div class="bench-page">
    <DatePicker.Root
      v-slot="{ presets }"
      v-model="value"
      data-bench="calendar"
      month="2026-01"
      :locale="locale"
    >
      <DatePicker.Field />
      <div>
        <DatePicker.Preset v-for="preset in presets" :id="preset.id" :key="preset.id" />
      </div>
      <div>
        <DatePicker.Prev>Prev</DatePicker.Prev>
        <DatePicker.Title data-bench="calendar-heading" />
        <DatePicker.Next>Next</DatePicker.Next>
      </div>
      <DatePicker.Grid v-slot="{ weekdays, weeks }">
        <div role="row">
          <span v-for="(name, index) in weekdays" :key="index" role="columnheader">
            {{ name }}
          </span>
        </div>
        <div v-for="(week, index) in weeks" :key="index" role="row">
          <DatePicker.Day v-for="cell in week" :key="cell.iso" v-slot="{ day }" :iso="cell.iso">
            <span>{{ day }}</span>
          </DatePicker.Day>
        </div>
      </DatePicker.Grid>
    </DatePicker.Root>
  </div>
</template>
