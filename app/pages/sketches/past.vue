<script setup lang="ts">
// Sketch of the past concerts archive Jason asked about: every performed
// concert, a section per season, newest season first. ?asof=YYYY-MM-DD.
useSeoMeta({ robots: "noindex, nofollow", title: "Past concerts sketch" });

const route = useRoute();
const asOf = computed(() => String(route.query.asof ?? "2027-05-20"));
const now = computed(() => Date.parse(`${asOf.value}T12:00:00-05:00`));

const { data: concerts } = await useAsyncData("sketch-past", () =>
  queryCollection("concerts").order("date", "ASC").all(),
);
type Concert = NonNullable<typeof concerts.value>[number];
const lastDate = (c: Concert) =>
  Math.max(...(c.performances?.length ? c.performances : [c]).map((p) => venueTime(p.date)));
const seasonStartYear = (value: string) => {
  const d = new Date(value);
  return d.getMonth() >= 6 ? d.getFullYear() : d.getFullYear() - 1;
};
const seasons = computed(() => {
  const by = new Map<number, Concert[]>();
  for (const c of concerts.value ?? []) {
    if (lastDate(c) >= now.value) continue;
    const y = seasonStartYear(c.date);
    if (!by.has(y)) by.set(y, []);
    by.get(y)!.push(c);
  }
  return [...by.entries()]
    .sort((a, b) => b[0] - a[0])
    .map(([y, list]) => ({ label: `${y}/${String(y + 1).slice(-2)}`, concerts: list }));
});
</script>

<template>
  <div class="bg-paper-50">
    <div class="mx-auto max-w-shell px-6 pb-16 lg:px-10">
      <div class="pt-10 pb-8 lg:pt-14">
        <h1 class="font-display text-3xl font-normal text-paper-900">Past concerts</h1>
        <p class="mt-3 max-w-[60ch] text-lg text-paper-700">Programmes, artists and photos from earlier seasons.</p>
      </div>
      <nav class="-mx-6 mb-10 border-y border-paper-300 px-6 py-3 lg:-mx-10 lg:px-10">
        <ul class="flex flex-wrap gap-x-6 gap-y-2">
          <li v-for="(s, i) in seasons" :key="s.label" class="text-base" :class="i === 0 ? 'font-bold text-paper-900' : 'font-medium text-paper-700'">{{ s.label }} season</li>
        </ul>
      </nav>
      <section v-for="s in seasons" :key="s.label" class="mb-14">
        <div class="mb-6 flex items-baseline justify-between border-b-2 border-paper-900 pb-3">
          <h2 class="font-sans text-2xl font-bold text-paper-900">{{ s.label }} season</h2>
          <span class="kws-eyebrow">{{ s.concerts.length }} concerts</span>
        </div>
        <div class="grid gap-7 sm:grid-cols-2 lg:grid-cols-3">
          <SketchPlayedCard v-for="c in s.concerts" :key="c.path" :title="c.title" :date="c.date" :series="c.series" :image="heroImage(c)?.src" :poster="posterFor(c.path)" :slug="c.path" :muted="false" />
        </div>
      </section>
    </div>
  </div>
</template>
