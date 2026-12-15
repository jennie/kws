// v-focus="'x% y%'": crops an object-cover image around a focus point, keeping
// it centred in the frame at every size. Runs on load and on resize.
export default defineNuxtPlugin((nuxtApp) => {
  const observers = new WeakMap<HTMLElement, ResizeObserver>();
  const apply = (el: HTMLImageElement, focus?: string) => {
    if (!focus || !el.naturalWidth) return;
    el.style.objectPosition = centredPosition(focus, el.naturalWidth, el.naturalHeight, el.clientWidth, el.clientHeight);
  };
  nuxtApp.vueApp.directive<HTMLElement, string | undefined>("focus", {
    getSSRProps: () => ({}),
    mounted(el, { value }) {
      const img = (el.tagName === "IMG" ? el : el.querySelector("img")) as HTMLImageElement | null;
      if (!img || !value) return;
      const run = () => apply(img, value);
      img.addEventListener("load", run);
      run();
      const ro = new ResizeObserver(run);
      ro.observe(img);
      observers.set(el, ro);
    },
    unmounted(el) {
      observers.get(el)?.disconnect();
    },
  });
});
