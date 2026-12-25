'use client';

import { useRef, useEffect, useState, useCallback } from 'react';
import { gsap } from 'gsap';

import './AccordionGallery.css';

/**
 * Prop type for `items` is inferred from this default, so every optional field
 * must be optional here — otherwise callers are forced to pass `link`/`poster`/etc.
 * @typedef {{
 *   image: string,
 *   label: string,
 *   link?: string,
 *   alt?: string,
 *   type?: 'image' | 'video' | 'iframe',
 *   poster?: string,
 *   width?: number,
 *   height?: number
 * }} GalleryItem
 */

/** @type {GalleryItem[]} */
const DEFAULT_ITEMS = [
  { image: 'https://picsum.photos/id/1015/900/1200', label: 'Canyon', link: '#' },
  { image: 'https://picsum.photos/id/1018/900/1200', label: 'Ridgeline', link: '#' },
  { image: 'https://picsum.photos/id/1039/900/1200', label: 'Falls', link: '#' },
  { image: 'https://picsum.photos/id/1043/900/1200', label: 'Harbour', link: '#' },
  { image: 'https://picsum.photos/id/1044/900/1200', label: 'Skyline', link: '#' }
];

const AccordionGallery = ({
  items = DEFAULT_ITEMS,
  defaultIndex = 2,
  accentColor = '#ffffff',
  overlayColor = '#060010',
  textColor = '#ffffff',
  height = 460,
  gap = 10,
  radius = 16,
  expandRatio = 0.52,
  orientation = 'horizontal',
  duration = 0.6,
  ease = 'power3.out',
  parallax = 0.5,
  tilt = 8,
  stagger = 0.06,
  trigger = 'hover',
  showLabels = true,
  grayscale = true,
  className = ''
}) => {
  const rootRef = useRef(null);
  const panelRefs = useRef([]);
  const mediaRefs = useRef([]);
  const barRefs = useRef([]);
  const textRefs = useRef([]);
  const videoRefs = useRef([]);
  const tlRef = useRef(null);
  const firstRunRef = useRef(true);
  const mediaSizeRef = useRef(320);

  const vertical = orientation === 'vertical';
  const count = items.length;
  const [active, setActive] = useState(Math.min(Math.max(defaultIndex, 0), count - 1));

  const prefersReduced =
    typeof window !== 'undefined' && window.matchMedia
      ? window.matchMedia('(prefers-reduced-motion: reduce)').matches
      : false;

  const applyLayout = useCallback(
    animate => {
      const panels = panelRefs.current;
      if (!panels.length) return;

      const r = Math.min(Math.max(expandRatio, 0.2), 0.9);
      const grow = count > 1 ? (r * (count - 1)) / (1 - r) : 1;
      const mediaSize = mediaSizeRef.current;

      tlRef.current?.kill();
      const dur = animate && !prefersReduced ? duration : 0;
      const tl = gsap.timeline();

      panels.forEach((panel, i) => {
        if (!panel) return;
        const isActive = i === active;
        const media = mediaRefs.current[i];
        const bar = barRefs.current[i];
        const text = textRefs.current[i];

        const rot = isActive ? 0 : i < active ? tilt : -tilt;
        const rotProp = vertical ? { rotateX: -rot } : { rotateY: rot };

        tl.to(panel, { flexGrow: isActive ? grow : 1, ...rotProp, duration: dur, ease }, 0);

        if (media) {
          const drift = Math.max(-1.5, Math.min(1.5, active - i));
          const shift = drift * parallax * mediaSize * 0.06;
          const gray = grayscale ? (isActive ? 0 : 1) : 0;
          tl.to(
            media,
            {
              xPercent: -50,
              yPercent: -50,
              x: vertical ? 0 : isActive ? 0 : shift,
              y: vertical ? (isActive ? 0 : shift) : 0,
              '--ag-gray': gray,
              '--ag-dim': isActive ? 0 : 0.35,
              duration: dur,
              ease
            },
            0
          );
        }

        if (showLabels && bar && text) {
          if (isActive) {
            tl.to([bar, text], { opacity: 1, x: 0, duration: dur, ease, stagger: prefersReduced ? 0 : stagger }, 0);
          } else {
            tl.to([bar, text], { opacity: 0, x: -14, duration: dur * 0.6, ease }, 0);
          }
        }
      });

      tlRef.current = tl;
    },
    [
      active,
      count,
      expandRatio,
      duration,
      ease,
      vertical,
      tilt,
      parallax,
      grayscale,
      showLabels,
      stagger,
      prefersReduced
    ]
  );

  useEffect(() => {
    const el = rootRef.current;
    if (!el) return;

    const measure = () => {
      // Layout dimensions, not getBoundingClientRect(): the Projects genie
      // animation scales a card wrapper with a CSS transform while it flies,
      // and the rect would report the shrunken size, locking the media at its
      // 140px floor after reopening. Also ignore zero-size measurements while
      // the section is hidden, so the full-size value survives until shown.
      const total = vertical ? el.clientHeight : el.clientWidth;
      if (!total) return;
      const usable = Math.max(total - gap * (count - 1), 120);
      const size = Math.max(140, usable * Math.min(Math.max(expandRatio, 0.2), 0.9) * 1.22);
      mediaSizeRef.current = size;
      el.style.setProperty('--ag-media-size', `${size}px`);
      applyLayout(!firstRunRef.current);
    };

    measure();
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    return () => ro.disconnect();
  }, [applyLayout, gap, count, expandRatio, vertical]);

  useEffect(() => {
    applyLayout(!firstRunRef.current);
    firstRunRef.current = false;
  }, [applyLayout]);

  // Drive video playback imperatively.
  //
  // The `autoPlay` attribute is only honoured when the element is first parsed;
  // React flipping it later on an already-mounted <video> is unreliable, so the
  // clip stayed paused even though the attribute was present. Calling play()/
  // pause() is what actually works. Videos are always muted, so play() satisfies
  // the browser autoplay policy and won't be blocked.
  useEffect(() => {
    const videos = videoRefs.current;
    if (!videos.length) return;

    let cancelled = false;

    videos.forEach((video, i) => {
      if (!video) return;
      if (i === active) {
        const attempt = video.play();
        // play() rejects if the element is removed or the source swaps mid-call;
        // that's benign here, so swallow it rather than surfacing an unhandled
        // promise rejection in the console.
        if (attempt && typeof attempt.catch === 'function') {
          attempt.catch(() => {});
        }
      } else {
        video.pause();
        try {
          video.currentTime = 0;
        } catch {
          // Seeking can throw before metadata loads; harmless.
        }
      }
    });

    return () => {
      cancelled = true;
    };
  }, [active, count]);

  useEffect(
    () => () => {
      tlRef.current?.kill();
      // Stop playback before unmount so audio/video decoding doesn't linger.
      videoRefs.current.forEach(video => video && video.pause());
    },
    []
  );

  // Defer off-screen media.
  //
  // Every panel's image was loading and decoding immediately, so a 19-image
  // gallery decoded ~19 full-resolution photos (most 3024x4032, several files
  // 1-3 MB) in one long task on the main thread — the source of the multi-second
  // blocking time. Images now start loading roughly one viewport before they're
  // reached, and decoding is handed off the main thread where supported.
  //
  // `rootMargin: '100% 0px'` = one viewport tall on both edges, so media begins
  // downloading about a screenful early and is ready by the time it's seen.
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const loads = [...root.querySelectorAll('.ag-panel__media img, .ag-panel__media video')]
      .map(el => ({ el, src: el.dataset.agSrc }))
      .filter(entry => entry.src);

    if (!loads.length) return;

    const start = el => {
      const src = el.dataset.agSrc;
      if (!src) return;
      el.src = src;
      delete el.dataset.agSrc;
    };

    // No IntersectionObserver (or reduced data preference): load everything.
    const connection =
      typeof navigator !== 'undefined' &&
      (navigator.connection || navigator.mozConnection || navigator.webkitConnection);
    if (typeof IntersectionObserver === 'undefined' || connection?.saveData) {
      loads.forEach(({ el }) => start(el));
      return;
    }

    const observer = new IntersectionObserver(
      entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          start(entry.target);
          observer.unobserve(entry.target);
        });
      },
      { rootMargin: '100% 0px', threshold: 0 }
    );

    loads.forEach(({ el }) => observer.observe(el));
    return () => observer.disconnect();
  }, [items]);

  // Nudge tiny drags to be treated as clicks so panels are usable on touch.
  const handleEnter = i => {
    if (trigger === 'hover') setActive(i);
  };

  const handleClick = (i, e) => {
    if (i !== active) {
      e.preventDefault();
      setActive(i);
    }
  };

  const handleKeyDown = (i, e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowDown') {
      e.preventDefault();
      setActive((i + 1) % count);
    } else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') {
      e.preventDefault();
      setActive((i - 1 + count) % count);
    }
  };

  return (
    <div
      ref={rootRef}
      className={`accordion-gallery${vertical ? ' accordion-gallery--vertical' : ''}${className ? ` ${className}` : ''}`}
      style={{
        '--ag-accent': accentColor,
        '--ag-overlay': overlayColor,
        '--ag-text': textColor,
        '--ag-gap': `${gap}px`,
        '--ag-radius': `${radius}px`,
        // Exposed so the mobile (stacked) layout can animate its min-height in
        // step with the GSAP timeline instead of hardcoding a second duration.
        '--ag-duration': `${duration}s`,
        height: vertical ? `${Math.round(height * 1.6)}px` : `${height}px`
      }}
      role="list"
      aria-label="Image accordion gallery"
    >
      {items.map((item, i) => {
        const isActive = i === active;
        const Tag = item.link ? 'a' : 'div';
        // Videos are detected by extension so callers don't have to tag every
        // item; an explicit `type: 'video'` also works for extensionless URLs.
        const isVideo =
          item.type === 'video' || /\.(mp4|webm|mov|m4v|ogv)$/i.test(item.image || '');
        // Third-party embeds (LinkedIn, Vimeo, ...). The panel is stretched to
        // fill its slot, so these need explicit dimensions instead of
        // object-fit, otherwise the iframe renders at its intrinsic size and
        // gets cropped.
        const isEmbed = item.type === 'iframe';
        return (
          <Tag
            key={i}
            ref={el => (panelRefs.current[i] = el)}
            className={`ag-panel${isActive ? ' ag-panel--active' : ''}`}
            style={{ borderRadius: `${radius}px` }}
            href={item.link || undefined}
            onClick={e => handleClick(i, e)}
            onMouseEnter={() => handleEnter(i)}
            onFocus={() => setActive(i)}
            onKeyDown={e => handleKeyDown(i, e)}
            role="listitem"
            tabIndex={0}
            aria-current={isActive ? 'true' : undefined}
            aria-label={item.label}
          >
            <span className="ag-panel__frame">
              <span className="ag-panel__media" ref={el => (mediaRefs.current[i] = el)}>
                {isEmbed ? (
                  <iframe
                    src={item.image}
                    title={item.alt || item.label || 'Embedded video'}
                    // No allow="autoplay": the embed is cross-origin, so we
                    // cannot start or pause it from here. It exposes its own
                    // controls.
                    loading="lazy"
                    allowFullScreen
                    className="ag-panel__embed"
                  />
                ) : isVideo ? (
                  <video
                    ref={el => (videoRefs.current[i] = el)}
                    // Not `src`: the IntersectionObserver effect assigns the real
                    // URL via data-ag-src shortly before the panel is reached.
                    data-ag-src={item.image}
                    poster={item.poster}
                    // Always silent: these are ambient clips with machine noise
                    // and speech. `muted` also satisfies browser autoplay policy —
                    // unmuted autoplay is blocked, so the clip would never start.
                    muted
                    loop
                    playsInline
                    // Block routes that could send audio to another device
                    // (AirPlay / Cast) or into picture-in-picture.
                    disablePictureInPicture
                    disableRemotePlayback
                    preload="none"
                    aria-label={item.alt || item.label || ''}
                  />
                ) : (
                  <img
                    data-ag-src={item.image}
                    alt={item.alt || item.label || ''}
                    // `decoding="async"` lets the browser decode off the main
                    // thread, avoiding a long blocking task when many photos
                    // become visible at once.
                    decoding="async"
                    width={item.width}
                    height={item.height}
                    draggable="false"
                  />
                )}
              </span>
              <span className="ag-panel__overlay" aria-hidden="true" />
            </span>
            {showLabels && (
              <span className="ag-panel__label" aria-hidden="true">
                <span className="ag-panel__bar" ref={el => (barRefs.current[i] = el)} />
                <span className="ag-panel__text" ref={el => (textRefs.current[i] = el)}>
                  {item.label}
                </span>
              </span>
            )}
          </Tag>
        );
      })}
    </div>
  );
};

export default AccordionGallery;
