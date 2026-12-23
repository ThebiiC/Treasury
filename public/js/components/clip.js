import { html } from '../lib/html.js';
import { reducedMotion } from '../lib/motion.js';

/** A short silent video that repeats. It loads and plays only while it is on screen. */
export function clip({ src, poster, label }) {
  return html`
    <video data-clip src="${src}" poster="${poster}" aria-label="${label}" muted loop playsinline preload="none"></video>
    <button type="button" class="clip-button" data-clip-button aria-label="Play video">
      <svg viewBox="0 0 16 16" aria-hidden="true">
        <path class="icon-play" d="M5 2.8v10.4L13 8z"/>
        <path class="icon-pause" d="M4.5 3h2v10h-2zM9.5 3h2v10h-2z"/>
      </svg>
    </button>`;
}

/** Plays the clip while it is in view, unless the visitor paused it or asks for less movement. */
export function startClip(root) {
  const video = root.querySelector('[data-clip]');
  const button = root.querySelector('[data-clip-button]');
  let wanted = !reducedMotion.matches && !navigator.connection?.saveData;

  video.muted = true;
  const play = () => video.play().catch(() => {
    // The browser blocked it from starting by itself. The Play button still works.
  });
  const showState = () => {
    button.setAttribute('aria-label', video.paused ? 'Play video' : 'Pause video');
    button.classList.toggle('is-playing', !video.paused);
  };
  video.addEventListener('play', showState);
  video.addEventListener('pause', showState);
  button.addEventListener('click', () => {
    wanted = video.paused;
    if (wanted) play();
    else video.pause();
  });

  new IntersectionObserver(([entry]) => {
    if (!entry.isIntersecting) video.pause();
    else if (wanted) play();
  }, { threshold: 0.25 }).observe(video);
}
