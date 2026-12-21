<script setup lang="ts">
const links = [
  { label: 'Concerts', to: '/' },
  { label: 'About', to: '/about' },
  { label: 'Community', to: '/community' },
  { label: 'Donate', to: '/donate' },
  { label: 'Contact', to: '/contact' }
]

// Newsletter sign-up, on every page (design guidelines, December 2026). The
// button opens the sign-up form in a dialog, so visitors stay on the site.
// Without JavaScript it is a plain link to the Mailchimp sign-up page.
const newsletterUrl = 'https://kwsymphony.us8.list-manage.com/subscribe?u=1135719e20fe09076414f20d6&id=bf756c6648'
const newsletterDialog = ref<HTMLDialogElement | null>(null)
const newsletterForm = ref<{ focus: () => void } | null>(null)

function openNewsletter() {
  const dialog = newsletterDialog.value
  if (!dialog || typeof dialog.showModal !== 'function') {
    window.location.assign(newsletterUrl)
    return
  }
  open.value = false
  dialog.showModal()
  nextTick(() => newsletterForm.value?.focus())
}

function closeNewsletter() {
  newsletterDialog.value?.close()
}

// A click on the backdrop lands on the dialog element itself; clicks on the
// panel land on its children.
function onDialogClick(event: MouseEvent) {
  if (event.target === newsletterDialog.value) closeNewsletter()
}

const route = useRoute()
const open = ref(false)
const toggleBtn = ref<HTMLButtonElement | null>(null)

function isActive(to: string) {
  if (to === '/') return route.path === '/' || route.path.startsWith('/concerts')
  return route.path === to || route.path.startsWith(to + '/')
}

// Close via Escape and return focus to the toggle, so focus isn't lost when the
// menu region unmounts.
function onEscape() {
  if (!open.value) return
  open.value = false
  nextTick(() => toggleBtn.value?.focus())
}

// Close the mobile menu after navigating.
watch(() => route.path, () => { open.value = false })
</script>

<template>
  <header class="border-b border-paper-200 bg-paper-50" @keydown.esc="onEscape">
    <div class="mx-auto flex max-w-shell items-center justify-between gap-6 px-6 py-5 lg:px-10">
      <NuxtLink
        to="/"
        class="shrink-0 no-underline"
        aria-label="Kitchener-Waterloo Symphony — Home"
      >
        <img
          src="/images/kws-logo.svg"
          alt=""
          class="hidden h-11 w-auto sm:block lg:h-12"
          width="2028"
          height="584"
        >
        <span class="font-display text-2xl font-bold leading-none tracking-[-0.01em] text-paper-900 sm:hidden">KWS</span>
      </NuxtLink>

      <!-- Tighter link padding and gap between md and lg. The five labels plus
           the logo need 813px at the lg spacing, so from 768px (where this row
           replaces the menu button) to about 813px the last link ran off the
           right edge and the page scrolled sideways - 768px being iPad
           portrait, not a hypothetical width. The lg spacing returns at
           1024px, and the labels are hardcoded, so this fits by measurement
           rather than by luck. -->
      <!-- With the newsletter button the row needs 858px, so the menu button
           stays until 880px, measured the same way. -->
      <nav class="hidden min-[880px]:ml-auto min-[880px]:block" aria-label="Primary">
        <ul class="flex items-center gap-1 lg:gap-2">
          <li v-for="link in links" :key="link.to">
            <NuxtLink
              :to="link.to"
              :class="[
                'inline-flex items-center px-2 py-2 text-base no-underline transition-colors lg:px-3',
                isActive(link.to)
                  ? 'font-bold text-paper-900'
                  : 'font-medium text-paper-700 hover:text-paper-900'
              ]"
            >
              {{ link.label }}
            </NuxtLink>
          </li>
        </ul>
      </nav>

      <a
        :href="newsletterUrl"
        aria-haspopup="dialog"
        class="ml-auto inline-flex min-h-11 items-center whitespace-nowrap border-2 border-paper-900 px-4 py-1.5 text-base font-semibold text-paper-900 no-underline transition-colors hover:bg-paper-900 hover:text-paper-50 min-[880px]:ml-0"
        @click.prevent="openNewsletter"
      >
        Newsletter
      </a>

      <button
        ref="toggleBtn"
        type="button"
        class="-mr-2 inline-flex h-11 w-11 items-center justify-center text-paper-900 min-[880px]:hidden"
        :aria-expanded="open"
        aria-controls="mobile-menu"
        @click="open = !open"
      >
        <span class="sr-only">{{ open ? 'Close menu' : 'Open menu' }}</span>
        <svg v-if="!open" width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M4 7h16M4 12h16M4 17h16" />
        </svg>
        <svg v-else width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
          <path d="M6 6l12 12M18 6 6 18" />
        </svg>
      </button>
    </div>

    <div v-if="open" id="mobile-menu" class="border-t border-paper-200 px-6 pb-6 pt-2 min-[880px]:hidden">
      <nav aria-label="Primary">
        <ul class="flex flex-col">
          <li v-for="link in links" :key="link.to">
            <NuxtLink
              :to="link.to"
              :class="[
                'block py-3 text-lg no-underline',
                isActive(link.to) ? 'font-bold text-paper-900' : 'font-medium text-paper-700'
              ]"
            >
              {{ link.label }}
            </NuxtLink>
          </li>
        </ul>
      </nav>
      <div class="mt-4 border-t border-paper-200 pt-4 text-base text-paper-700">
        <p><a href="mailto:info@kwsymphony.com">info@kwsymphony.com</a></p>
        <p>c/o Catalyst Commons, 210-137 Glasgow St, Office# 315, Kitchener, ON N2G&nbsp;4X8</p>
      </div>
    </div>

    <dialog
      ref="newsletterDialog"
      class="kws-newsletter-dialog m-auto w-[calc(100%-2rem)] max-w-lg border-2 border-paper-900 bg-paper-50 p-0 text-paper-800"
      aria-labelledby="newsletter-dialog-title"
      @click="onDialogClick"
    >
      <div class="relative space-y-3 p-6 sm:p-8">
        <button
          type="button"
          class="absolute right-2 top-2 inline-flex h-11 w-11 items-center justify-center text-paper-900"
          @click="closeNewsletter"
        >
          <span class="sr-only">Close</span>
          <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
            <path d="M6 6l12 12M18 6 6 18" />
          </svg>
        </button>
        <h2 id="newsletter-dialog-title" class="pr-10 text-2xl font-bold text-paper-900">
          Newsletter
        </h2>
        <p class="text-base text-paper-700">
          Subscribe for season announcements and concert reminders.
        </p>
        <NewsletterForm ref="newsletterForm" />
      </div>
    </dialog>
  </header>
</template>
