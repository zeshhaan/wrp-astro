/** Progressively enhance short, silent workshop demonstrations. The full guide stays click-to-play. */
class WorkshopClip extends HTMLElement {
  private cleanup?: () => void;

  connectedCallback() {
    const video = this.querySelector('video');
    if (!video || !('IntersectionObserver' in window)) return;

    const motion = matchMedia('(prefers-reduced-motion: reduce)');
    const connection = (navigator as Navigator & {
      connection?: EventTarget & { saveData?: boolean; effectiveType?: string };
    }).connection;
    const events = new AbortController();
    const options = { signal: events.signal };
    let inView = false;
    let pausedByVisitor = false;
    let automaticPause = false;

    const update = () => {
      const allowMotion = !motion.matches && !connection?.saveData && !connection?.effectiveType?.endsWith('2g');
      if (inView && !document.hidden && allowMotion) {
        if (!pausedByVisitor && video.paused) void video.play().catch(() => {});
      } else if (!video.paused) {
        automaticPause = true;
        video.pause();
      }
    };

    video.addEventListener('pause', () => {
      if (!automaticPause) pausedByVisitor = true;
      automaticPause = false;
    }, options);
    video.addEventListener('play', () => { pausedByVisitor = false; }, options);
    const observer = new IntersectionObserver(([entry]) => {
      inView = entry.intersectionRatio >= 0.45;
      update();
    }, { threshold: [0, 0.45] });
    observer.observe(video);
    document.addEventListener('visibilitychange', update, options);
    motion.addEventListener('change', update, options);
    connection?.addEventListener('change', update, options);
    this.cleanup = () => {
      observer.disconnect();
      events.abort();
      video.pause();
    };
  }

  disconnectedCallback() {
    this.cleanup?.();
  }
}

if (!customElements.get('workshop-clip')) customElements.define('workshop-clip', WorkshopClip);
