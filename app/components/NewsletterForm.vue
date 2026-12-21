<script setup lang="ts">
// Newsletter sign-up form, used in the footer and in the header's Newsletter
// dialog.
// Inline newsletter feedback. The form keeps its native action/method/target,
// so it still posts to Mailchimp in a new tab if JS fails. With JS, we submit
// via Mailchimp's JSONP endpoint (no CORS) and report the result inline.
type Status = "idle" | "loading" | "success" | "error";
const status = ref<Status>("idle");
const message = ref("");

function onSubmit(event: Event) {
  const form = event.target as HTMLFormElement;
  const data = new URLSearchParams(new FormData(form) as unknown as string[][]);
  const callback = "kwsMcJsonp_" + Date.now();
  const url =
    form.action.replace("/post?", "/post-json?") +
    "&" +
    data.toString() +
    "&c=" +
    callback;

  status.value = "loading";
  message.value = "";

  const script = document.createElement("script");
  const cleanup = () => {
    delete (window as unknown as Record<string, unknown>)[callback];
    script.remove();
  };
  (window as unknown as Record<string, unknown>)[callback] = (response: {
    result: string;
    msg: string;
  }) => {
    if (response.result === "success") {
      status.value = "success";
      message.value = "Thanks for signing up!";
      form.reset();
    } else if (response.result === "redirect") {
      // Mailchimp requires a captcha on this audience (msg is "captcha").
      // JSONP can't present the challenge, so it asks us to hand off to the
      // hosted form, which renders the captcha and prefills EMAIL from the
      // query string. Same-tab: a new tab opened from this callback, outside
      // a user gesture, would be blocked.
      cleanup();
      message.value = "Taking you to a secure form to finish subscribing.";
      window.location.assign(form.action + "&" + data.toString());
      return;
    } else {
      status.value = "error";
      message.value =
        response.msg?.replace(/<[^>]*>/g, "") ||
        "Something went wrong. Please try again.";
    }
    cleanup();
  };
  script.onerror = () => {
    status.value = "error";
    message.value = "Couldn't reach the newsletter service. Please try again.";
    cleanup();
  };
  script.src = url;
  document.body.appendChild(script);
}

// Lets the header dialog put focus in the email field when it opens.
const emailInput = ref<HTMLInputElement | null>(null);
defineExpose({ focus: () => emailInput.value?.focus() });
</script>

<template>
  <form
    class="space-y-3"
    action="https://kwsymphony.us8.list-manage.com/subscribe/post?u=1135719e20fe09076414f20d6&id=bf756c6648&f_id=00e117e1f0"
    method="post"
    target="_blank"
    @submit.prevent="onSubmit"
  >
    <div class="flex flex-col gap-2 sm:flex-row">
      <input
        ref="emailInput"
        type="email"
        name="EMAIL"
        placeholder="you@example.com"
        required
        autocomplete="email"
        aria-label="Email address"
        class="min-h-12 w-full min-w-0 flex-1 border border-paper-500 bg-paper-50 px-3 py-2.5 text-base text-paper-900 placeholder:text-paper-600"
      >
      <button
        type="submit"
        :disabled="status === 'loading'"
        class="inline-flex min-h-12 items-center justify-center border-2 border-paper-900 bg-paper-900 px-6 py-2.5 font-semibold text-paper-50 transition-colors hover:bg-paper-50 hover:text-paper-900 disabled:cursor-default"
      >
        {{ status === "loading" ? "Subscribing…" : "Subscribe" }}
      </button>
    </div>
    <input type="hidden" name="tags" value="3169692">
    <!-- Mailchimp anti-bot honeypot; real users leave it empty -->
    <div aria-hidden="true" class="absolute -left-[5000px]">
      <input
        type="text"
        name="b_1135719e20fe09076414f20d6_bf756c6648"
        tabindex="-1"
        value=""
        autocomplete="off"
      >
    </div>
    <!-- CASL express consent: unbundled, unchecked by default, required -->
    <label class="flex items-start gap-2 text-base text-paper-700">
      <input type="checkbox" required class="mt-1.5 size-4 shrink-0 accent-paper-900">
      <span>I agree to receive email updates from the KWS. You can unsubscribe at any time.</span>
    </label>
    <p
      v-if="message"
      role="status"
      aria-live="polite"
      class="text-base font-semibold"
      :class="
        status === 'success'
          ? 'bg-paper-900 px-4 py-3 text-paper-50'
          : status === 'error'
            ? 'border-2 border-paper-900 px-4 py-3 text-paper-900'
            : 'text-paper-900'
      "
    >
      {{ message }}
    </p>
  </form>
</template>
