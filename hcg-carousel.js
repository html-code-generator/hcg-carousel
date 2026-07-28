/**
 * hcg-carousel - vanilla JS content carousel / slider
 * HTML Code Generator (https://www.html-code-generator.com/javascript/carousel-library)
 * Version: 1.0.0
 * License: MIT
 */
(function (global, factory) {
  if (typeof module === 'object' && typeof module.exports === 'object') {
    module.exports = factory();
  } else if (typeof define === 'function' && define.amd) {
    define(factory);
  } else {
    global.HcgCarousel = factory();
  }
})(typeof self !== 'undefined' ? self : this, () => {
  'use strict';

  const VERSION = '1.0.0';
  const INSTANCE_KEY = '_hcgCarousel';
  const CSS_CLASS = 'hcg-carousel';
  const LIB_PREFIX = 'hcg-carousel';

  const INSTANCES = [];

  const DEFAULTS = {
    index: 0,
    loop: true,
    autoplay: false,
    interval: 3000,
    pauseOnHover: true,
    pauseOnFocus: true,
    slidesToShow: 1,
    slidesToScroll: 1,
    gap: 0,
    duration: 400,
    easing: 'ease',
    arrows: true,
    dots: true,
    swipe: true,
    keyboard: true,
    disabled: false,
    ariaLabel: 'Carousel',
    onChange: null,
    afterChange: null,
  };

  const assign = (target, ...sources) => {
    for (const src of sources) {
      if (!src) continue;
      for (const key in src) {
        if (Object.prototype.hasOwnProperty.call(src, key)) {
          target[key] = src[key];
        }
      }
    }
    return target;
  };

  const toElements = (target) => {
    if (!target) return [];
    if (typeof target === 'string') {
      return [...document.querySelectorAll(target)];
    }
    if (target.nodeType === 1) return [target];
    if (typeof target.length === 'number') {
      return [...target].filter((node) => node && node.nodeType === 1);
    }
    return [];
  };

  const parseIndex = (value, fallback) => {
    if (value == null || value === '') return fallback;
    const parsed = parseInt(value, 10);
    return Number.isNaN(parsed) ? fallback : parsed;
  };

  const resolveElement = (target) => (
    typeof target === 'string' ? document.querySelector(target) : target
  );

  const applyOptions = (instance, options) => {
    if (!options || typeof options !== 'object') return;
    for (const key in options) {
      if (Object.prototype.hasOwnProperty.call(options, key)) {
        instance.setOption(key, options[key]);
      }
    }
  };

  class Carousel {
    constructor(element, options) {
      this.el = element;
      this.options = assign({}, DEFAULTS, options || {});
      this._destroyed = false;
      this._initialIndex = this.options.index;
      this._index = 0;
      this._maxIndex = 0;
      this._stepPx = 0;
      this._animating = false;
      this._pendingAfterChange = false;
      this._autoplayTimer = null;
      this._lastAutoplayInterval = null;
      this._hoverPaused = false;
      this._focusPaused = false;
      this._pointerId = null;
      this._dragStartX = 0;
      this._dragStartY = 0;
      this._dragDeltaX = 0;
      this._dragAxis = null;
      this._resizeTimer = null;
      this._resizeObserver = null;
      this._animationTimer = null;
      this._arrowsBound = false;
      this._dotsBound = false;
      this._createdArrows = false;
      this._createdDots = false;

      const autoplayOpt = this.options.autoplay;
      if (typeof autoplayOpt === 'number' && autoplayOpt > 0) {
        this._lastAutoplayInterval = autoplayOpt;
      }

      this._viewport = null;
      this._track = null;
      this._slides = [];
      this._prevButton = null;
      this._nextButton = null;
      this._dotsRoot = null;
      this._dotButtons = [];
      this._ariaLiveEl = null;

      this._onPrevClick = () => {
        if (this.options.disabled) return;
        this.prev();
      };

      this._onNextClick = () => {
        if (this.options.disabled) return;
        this.next();
      };

      this._onDotClick = (event) => {
        if (this.options.disabled) return;
        const button = event.currentTarget;
        const pageIndex = button.getAttribute('data-page-index');
        if (pageIndex != null) {
          const parsed = parseInt(pageIndex, 10);
          if (!Number.isNaN(parsed)) {
            this.goTo(parsed * this._getScrollStep());
          }
          return;
        }
        const slideIndex = parseInt(button.getAttribute('data-slide-index'), 10);
        if (!Number.isNaN(slideIndex)) {
          this.goTo(slideIndex);
        }
      };

      this._onKeydown = (event) => {
        if (!this.options.keyboard || this.options.disabled) return;
        if (event.key === 'ArrowLeft') {
          event.preventDefault();
          this.prev();
        } else if (event.key === 'ArrowRight') {
          event.preventDefault();
          this.next();
        }
      };

      this._onPointerDown = (event) => {
        if (!this.options.swipe || this.options.disabled) return;
        if (event.pointerType === 'mouse' && event.button !== 0) return;
        if (this._pointerId != null) return;

        if (event.pointerType === 'mouse') {
          event.preventDefault();
        }

        this._pointerId = event.pointerId;
        this._dragStartX = event.clientX;
        this._dragStartY = event.clientY;
        this._dragDeltaX = 0;
        this._dragAxis = null;

        if (event.pointerType === 'mouse') {
          this._track.style.transition = 'none';
          this._viewport.classList.add('hcg-carousel-dragging');
        }

        this._viewport.setPointerCapture(event.pointerId);

        const selection = window.getSelection?.();
        if (selection && selection.removeAllRanges) {
          selection.removeAllRanges();
        }
      };

      this._onPointerMove = (event) => {
        if (this._pointerId !== event.pointerId) return;

        const deltaX = event.clientX - this._dragStartX;
        const deltaY = event.clientY - this._dragStartY;

        if (this._dragAxis == null) {
          if (Math.abs(deltaX) < 5 && Math.abs(deltaY) < 5) return;
          this._dragAxis = Math.abs(deltaX) >= Math.abs(deltaY) ? 'x' : 'y';
          if (this._dragAxis === 'y') {
            this._pointerId = null;
            this._dragAxis = null;
            this._clearDragState();
            try {
              this._viewport.releasePointerCapture(event.pointerId);
            } catch (ignore) {
              // pointer may already be released
            }
            return;
          }
          event.preventDefault();
          this._track.style.transition = 'none';
          this._viewport.classList.add('hcg-carousel-dragging');
        }

        if (this._dragAxis !== 'x') return;

        event.preventDefault();
        this._dragDeltaX = deltaX;
        const dragOffset = this._clampDragOffset(this._offsetForIndex(this._index) - deltaX);
        this._applyTransform(dragOffset, false);
      };

      this._onPointerUp = (event) => {
        if (this._pointerId !== event.pointerId) return;

        const threshold = Math.min(80, (this._viewport.clientWidth || 200) * 0.18);
        const delta = this._dragDeltaX;
        this._pointerId = null;
        this._dragDeltaX = 0;
        this._dragAxis = null;
        this._clearDragState();

        try {
          this._viewport.releasePointerCapture(event.pointerId);
        } catch (ignore) {
          // pointer may already be released
        }

        if (Math.abs(delta) >= threshold) {
          const step = this._getScrollStep();
          if (delta > 0) {
            if (this._index > 0) this.prev();
            else this._applyPosition(true);
          } else if (this._index + step <= this._maxIndex) {
            this.next();
          } else {
            this._applyPosition(true);
          }
        } else {
          this._applyPosition(true);
        }
      };

      this._onPointerCancel = (event) => {
        if (this._pointerId !== event.pointerId) return;
        this._pointerId = null;
        this._dragDeltaX = 0;
        this._dragAxis = null;
        this._clearDragState();
        this._applyPosition(true);
      };

      this._onSelectStart = (event) => {
        if (this._pointerId != null) {
          event.preventDefault();
        }
      };

      this._clearDragState = () => {
        if (this._viewport) {
          this._viewport.classList.remove('hcg-carousel-dragging');
        }
      };

      this._onMouseEnter = () => {
        if (!this.options.pauseOnHover) return;
        this._hoverPaused = true;
        this.pause();
      };

      this._onMouseLeave = () => {
        if (!this.options.pauseOnHover) return;
        this._hoverPaused = false;
        this._syncAutoplay();
      };

      this._onFocusIn = () => {
        if (!this.options.pauseOnFocus) return;
        this._focusPaused = true;
        this.pause();
      };

      this._onFocusOut = (event) => {
        if (!this.options.pauseOnFocus) return;
        const related = event.relatedTarget;
        if (related && this.el.contains(related)) return;
        this._focusPaused = false;
        this._syncAutoplay();
      };

      this._onResize = () => {
        if (this._resizeTimer != null) {
          window.clearTimeout(this._resizeTimer);
        }
        this._resizeTimer = window.setTimeout(() => {
          this._resizeTimer = null;
          this._remeasure();
          this._applyPosition(false);
        }, 100);
      };

      this._onTransitionEnd = (event) => {
        if (event.target !== this._track) return;
        if (event.propertyName !== 'transform' && event.propertyName !== '-webkit-transform') return;
        if (!this._animating) return;
        this._finishTransition();
      };

      this._init();
    }

    _init() {
      const element = this.el;
      element.classList.add(CSS_CLASS);

      this._viewport = element.querySelector('.hcg-carousel-viewport');
      this._track = element.querySelector('.hcg-carousel-track');

      if (!this._viewport || !this._track) {
        throw new Error(`${LIB_PREFIX}: .hcg-carousel-viewport and .hcg-carousel-track are required`);
      }

      this._collectSlides();

      element.setAttribute('role', 'region');
      element.setAttribute('aria-roledescription', 'carousel');
      element.setAttribute('aria-label', this.options.ariaLabel);
      this._ensureAriaLive();

      this._syncControls();
      this._syncCssVars();
      this._bindEvents();
      this._remeasure();

      const startIndex = this._clampIndex(this.options.index);
      this._index = startIndex;
      this._applyPosition(false);
      this._syncAutoplay();
      this._syncDisabled();

      this.el[INSTANCE_KEY] = this;
      INSTANCES.push(this);
    }

    _collectSlides() {
      this._slides = [...this._track.children].filter((node) => node.nodeType === 1);
      if (!this._slides.length) {
        throw new Error(`${LIB_PREFIX}: at least one slide element is required inside .hcg-carousel-track`);
      }

      this._slides.forEach((slide, slideIndex) => {
        slide.classList.add('hcg-carousel-slide');
        slide.setAttribute('role', 'group');
        slide.setAttribute('aria-roledescription', 'slide');
        slide.setAttribute('aria-label', `${slideIndex + 1} of ${this._slides.length}`);
      });
    }

    _getEffectiveDuration() {
      return Math.max(0, this.options.duration);
    }

    _ensureAriaLive() {
      if (this._ariaLiveEl) return;
      this._ariaLiveEl = document.createElement('div');
      this._ariaLiveEl.className = 'hcg-carousel-live';
      this._ariaLiveEl.setAttribute('aria-live', 'polite');
      this._ariaLiveEl.setAttribute('aria-atomic', 'true');
      this.el.appendChild(this._ariaLiveEl);
    }

    _announceSlide() {
      if (!this._ariaLiveEl) return;
      const slidesToShow = Math.max(1, this.options.slidesToShow);
      const start = this._index + 1;
      const end = Math.min(this._index + slidesToShow, this._slides.length);
      if (start === end) {
        this._ariaLiveEl.textContent = `Slide ${start} of ${this._slides.length}`;
      } else {
        this._ariaLiveEl.textContent = `Slides ${start}-${end} of ${this._slides.length}`;
      }
    }

    _getScrollStep() {
      const slidesToShow = Math.max(1, this.options.slidesToShow);
      const scroll = Math.max(1, parseInt(this.options.slidesToScroll, 10) || 1);
      return Math.min(scroll, slidesToShow, this._slides.length);
    }

    _getPageCount() {
      if (!this._slides.length) return 0;
      const slidesToShow = Math.max(1, this.options.slidesToShow);
      if (this._slides.length <= slidesToShow) return 1;
      const step = this._getScrollStep();
      const maxIndex = Math.max(0, this._slides.length - slidesToShow);
      return Math.floor(maxIndex / step) + 1;
    }

    _getPageIndex(slideIndex) {
      const step = this._getScrollStep();
      return Math.floor(slideIndex / step);
    }

    _rebuildDots() {
      if (!this._dotsRoot) return;

      this._unbindDotEvents();
      this._dotsRoot.innerHTML = '';

      const pageCount = this._getPageCount();
      const step = this._getScrollStep();
      this._dotButtons = [];

      for (let pageIndex = 0; pageIndex < pageCount; pageIndex++) {
        const slideIndex = pageIndex * step;
        const slide = this._slides[slideIndex];
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'hcg-carousel-dot';
        button.setAttribute('role', 'tab');
        button.setAttribute('data-page-index', String(pageIndex));
        button.setAttribute('aria-label', `Go to slide ${slideIndex + 1}`);
        if (slide?.id) {
          button.setAttribute('aria-controls', slide.id);
        }
        this._dotsRoot.appendChild(button);
        this._dotButtons.push(button);
      }

      this._bindDotEvents();
    }

    _syncControls() {
      const element = this.el;

      this._prevButton = element.querySelector('.hcg-carousel-prev') || this._prevButton;
      this._nextButton = element.querySelector('.hcg-carousel-next') || this._nextButton;
      this._dotsRoot = element.querySelector('.hcg-carousel-dots') || this._dotsRoot;

      if (this.options.arrows) {
        if (!this._prevButton) {
          this._prevButton = document.createElement('button');
          this._prevButton.type = 'button';
          this._prevButton.className = 'hcg-carousel-arrow hcg-carousel-prev';
          this._prevButton.setAttribute('aria-label', 'Previous slide');
          this._prevButton.innerHTML = '&#8249;';
          element.appendChild(this._prevButton);
          this._createdArrows = true;
        }
        if (!this._nextButton) {
          this._nextButton = document.createElement('button');
          this._nextButton.type = 'button';
          this._nextButton.className = 'hcg-carousel-arrow hcg-carousel-next';
          this._nextButton.setAttribute('aria-label', 'Next slide');
          this._nextButton.innerHTML = '&#8250;';
          element.appendChild(this._nextButton);
          this._createdArrows = true;
        }
        this._prevButton.hidden = false;
        this._nextButton.hidden = false;
        this._bindArrowEvents();
      } else {
        this._unbindArrowEvents();
        if (this._createdArrows) {
          this._prevButton?.remove();
          this._nextButton?.remove();
          this._prevButton = null;
          this._nextButton = null;
          this._createdArrows = false;
        } else if (this._prevButton && this._nextButton) {
          this._prevButton.hidden = true;
          this._nextButton.hidden = true;
        }
      }

      if (this.options.dots) {
        if (!this._dotsRoot) {
          this._dotsRoot = document.createElement('div');
          this._dotsRoot.className = 'hcg-carousel-dots';
          this._dotsRoot.setAttribute('role', 'tablist');
          this._dotsRoot.setAttribute('aria-label', 'Choose slide');
          element.appendChild(this._dotsRoot);
          this._createdDots = true;
        }

        this._dotsRoot.hidden = false;

        if (this._createdDots || !this._dotsRoot.children.length) {
          this._rebuildDots();
        } else {
          this._dotButtons = [...this._dotsRoot.querySelectorAll('.hcg-carousel-dot, button')];
          this._bindDotEvents();
        }
        this._syncDots();
      } else {
        this._unbindDotEvents();
        if (this._createdDots && this._dotsRoot) {
          this._dotsRoot.remove();
          this._dotsRoot = null;
          this._dotButtons = [];
          this._createdDots = false;
        } else if (this._dotsRoot) {
          this._dotsRoot.hidden = true;
        }
      }
    }

    _bindArrowEvents() {
      if (this._arrowsBound) return;
      if (this._prevButton) {
        this._prevButton.addEventListener('click', this._onPrevClick);
      }
      if (this._nextButton) {
        this._nextButton.addEventListener('click', this._onNextClick);
      }
      this._arrowsBound = true;
    }

    _unbindArrowEvents() {
      if (!this._arrowsBound) return;
      if (this._prevButton) {
        this._prevButton.removeEventListener('click', this._onPrevClick);
      }
      if (this._nextButton) {
        this._nextButton.removeEventListener('click', this._onNextClick);
      }
      this._arrowsBound = false;
    }

    _bindDotEvents() {
      if (this._dotsBound) return;
      this._dotButtons.forEach((button) => {
        button.addEventListener('click', this._onDotClick);
      });
      this._dotsBound = true;
    }

    _unbindDotEvents() {
      if (!this._dotsBound) return;
      this._dotButtons.forEach((button) => {
        button.removeEventListener('click', this._onDotClick);
      });
      this._dotsBound = false;
    }

    _syncHoverListeners() {
      this.el.removeEventListener('mouseenter', this._onMouseEnter);
      this.el.removeEventListener('mouseleave', this._onMouseLeave);
      if (this.options.pauseOnHover) {
        this.el.addEventListener('mouseenter', this._onMouseEnter);
        this.el.addEventListener('mouseleave', this._onMouseLeave);
      } else if (this._hoverPaused) {
        this._hoverPaused = false;
        this._syncAutoplay();
      }
    }

    _observeResize() {
      if (typeof ResizeObserver === 'undefined') {
        window.addEventListener('resize', this._onResize);
        return;
      }

      this._resizeObserver = new ResizeObserver(() => {
        this._onResize();
      });
      this._resizeObserver.observe(this._viewport);
    }

    _bindEvents() {
      this.el.addEventListener('keydown', this._onKeydown);
      this.el.addEventListener('focusin', this._onFocusIn);
      this.el.addEventListener('focusout', this._onFocusOut);
      this._viewport.addEventListener('pointerdown', this._onPointerDown);
      this._viewport.addEventListener('pointermove', this._onPointerMove);
      this._viewport.addEventListener('pointerup', this._onPointerUp);
      this._viewport.addEventListener('pointercancel', this._onPointerCancel);
      this._viewport.addEventListener('selectstart', this._onSelectStart);
      this._track.addEventListener('transitionend', this._onTransitionEnd);
      this._syncHoverListeners();
      this._observeResize();
    }

    _unbindEvents() {
      this._unbindArrowEvents();
      this._unbindDotEvents();

      this.el.removeEventListener('keydown', this._onKeydown);
      this.el.removeEventListener('focusin', this._onFocusIn);
      this.el.removeEventListener('focusout', this._onFocusOut);
      this._viewport.removeEventListener('pointerdown', this._onPointerDown);
      this._viewport.removeEventListener('pointermove', this._onPointerMove);
      this._viewport.removeEventListener('pointerup', this._onPointerUp);
      this._viewport.removeEventListener('pointercancel', this._onPointerCancel);
      this._viewport.removeEventListener('selectstart', this._onSelectStart);
      this._track.removeEventListener('transitionend', this._onTransitionEnd);
      this.el.removeEventListener('mouseenter', this._onMouseEnter);
      this.el.removeEventListener('mouseleave', this._onMouseLeave);
      window.removeEventListener('resize', this._onResize);

      if (this._resizeObserver) {
        this._resizeObserver.disconnect();
        this._resizeObserver = null;
      }

      if (this._resizeTimer != null) {
        window.clearTimeout(this._resizeTimer);
        this._resizeTimer = null;
      }
    }

    _syncCssVars() {
      const slidesToShow = Math.max(1, this.options.slidesToShow);
      const gap = Math.max(0, this.options.gap);
      const duration = this._getEffectiveDuration();
      const easing = this.options.easing || 'ease';

      this.el.style.setProperty('--hcg-carousel-slides', String(slidesToShow));
      this.el.style.setProperty('--hcg-carousel-gap', `${gap}px`);
      this.el.style.setProperty('--hcg-carousel-duration', `${duration}ms`);
      this.el.style.setProperty('--hcg-carousel-easing', easing);
    }

    _measure() {
      const slidesToShow = Math.max(1, this.options.slidesToShow);
      this._maxIndex = Math.max(0, this._slides.length - slidesToShow);

      const firstSlide = this._slides[0];
      if (!firstSlide) {
        this._stepPx = 0;
        return;
      }

      const slideRect = firstSlide.getBoundingClientRect();
      const gap = Math.max(0, this.options.gap);
      this._stepPx = slideRect.width + gap;
    }

    _remeasure() {
      this._measure();
      this._index = this._clampIndex(this._index);
    }

    _offsetForIndex(index) {
      return index * this._stepPx;
    }

    _clampDragOffset(offsetPx) {
      const maxOffset = this._offsetForIndex(this._maxIndex);
      const maxExtra = this._stepPx * 0.9;
      const step = this._getScrollStep();
      const atStart = this._index <= 0;
      const atEnd = this._index + step > this._maxIndex;

      let min = 0;
      let max = maxOffset;

      if (atStart) min = -maxExtra;
      if (atEnd) max = maxOffset + maxExtra;

      if (offsetPx < min) return min;
      if (offsetPx > max) return max;
      return offsetPx;
    }

    _clampIndex(index) {
      const maxIndex = this._maxIndex;
      if (this.options.loop && this._slides.length > 0) {
        if (index < 0) return maxIndex;
        if (index > maxIndex) return 0;
        return index;
      }
      if (index < 0) return 0;
      if (index > maxIndex) return maxIndex;
      return index;
    }

    _clearAnimationTimer() {
      if (this._animationTimer != null) {
        window.clearTimeout(this._animationTimer);
        this._animationTimer = null;
      }
    }

    _finishTransition() {
      this._clearAnimationTimer();
      if (!this._animating && !this._pendingAfterChange) return;
      this._animating = false;
      if (this._pendingAfterChange) {
        this._pendingAfterChange = false;
        this._emitAfterChange();
      }
    }

    _applyTransform(offsetPx, animate) {
      const duration = animate ? this._getEffectiveDuration() : 0;
      const easing = this.options.easing || 'ease';

      this._clearAnimationTimer();

      if (duration > 0 && animate) {
        this._animating = true;
        this._track.style.transition = `transform ${duration}ms ${easing}`;
        this._animationTimer = window.setTimeout(() => {
          this._animationTimer = null;
          this._finishTransition();
        }, duration + 32);
      } else {
        this._animating = false;
        this._track.style.transition = 'none';
      }

      this._track.style.transform = `translate3d(${-offsetPx}px, 0, 0)`;
    }

    _applyPosition(animate) {
      this._applyTransform(this._offsetForIndex(this._index), animate);
      this._syncAria();
      this._syncDots();
      this._syncArrows();
    }

    _syncAria() {
      const slidesToShow = Math.max(1, this.options.slidesToShow);
      const visibleStart = this._index;
      const visibleEnd = this._index + slidesToShow - 1;
      const active = document.activeElement;

      // Never apply aria-hidden/inert while a slide (or its descendant) still has focus.
      if (active && this.el.contains(active)) {
        for (let slideIndex = 0; slideIndex < this._slides.length; slideIndex++) {
          const slide = this._slides[slideIndex];
          const visible = slideIndex >= visibleStart && slideIndex <= visibleEnd;
          if (!visible && slide.contains(active)) {
            if (typeof this.el.focus === 'function') {
              this.el.focus({ preventScroll: true });
            }
            break;
          }
        }
      }

      this._slides.forEach((slide, slideIndex) => {
        const visible = slideIndex >= visibleStart && slideIndex <= visibleEnd;
        slide.setAttribute('aria-hidden', visible ? 'false' : 'true');
        // Keep slides out of the tab order; the carousel root and controls handle keyboard nav.
        // Visible slides used to use tabIndex=0, which focused on click and then tripped
        // Chrome's "aria-hidden on focused element" warning when the slide advanced.
        slide.tabIndex = -1;
        if ('inert' in slide) {
          slide.inert = !visible;
        }
      });
    }

    _syncDots() {
      if (!this._dotButtons.length) return;

      const activePage = this._getPageIndex(this._index);
      this._dotButtons.forEach((button, dotIndex) => {
        const active = dotIndex === activePage;
        button.classList.toggle('hcg-carousel-dot-active', active);
        button.setAttribute('aria-selected', active ? 'true' : 'false');
        button.tabIndex = active ? 0 : -1;
      });
    }

    _syncArrows() {
      const disabled = !!this.options.disabled;
      const step = this._getScrollStep();

      if (!this.options.loop) {
        if (this._prevButton) {
          this._prevButton.disabled = disabled || this._index <= 0;
        }
        if (this._nextButton) {
          this._nextButton.disabled = disabled || this._index + step > this._maxIndex;
        }
      } else if (this._prevButton && this._nextButton) {
        this._prevButton.disabled = disabled;
        this._nextButton.disabled = disabled;
      }
    }

    _syncDisabled() {
      this.el.classList.toggle(`${CSS_CLASS}-disabled`, !!this.options.disabled);
      this.el.tabIndex = this.options.disabled ? -1 : 0;
      this._syncArrows();
    }

    _getAutoplayInterval() {
      if (this.options.autoplay === true) return this.options.interval;
      if (typeof this.options.autoplay === 'number' && this.options.autoplay > 0) {
        return this.options.autoplay;
      }
      return 0;
    }

    _clearAutoplayTimer() {
      if (this._autoplayTimer != null) {
        window.clearTimeout(this._autoplayTimer);
        this._autoplayTimer = null;
      }
    }

    _scheduleAutoplayTick(intervalMs) {
      this._autoplayTimer = window.setTimeout(() => {
        this._autoplayTimer = null;
        if (!this.options.disabled && !this._hoverPaused && !this._focusPaused && !this._animating) {
          this.next();
        }
        const nextInterval = this._getAutoplayInterval();
        if (nextInterval && !this.options.disabled && !this._hoverPaused && !this._focusPaused) {
          this._scheduleAutoplayTick(nextInterval);
        }
      }, intervalMs);
    }

    _syncAutoplay() {
      this._clearAutoplayTimer();
      const intervalMs = this._getAutoplayInterval();
      if (!intervalMs || this.options.disabled || this._hoverPaused || this._focusPaused) return;
      this._scheduleAutoplayTick(intervalMs);
    }

    _emitChange() {
      if (typeof this.options.onChange === 'function') {
        this.options.onChange({
          index: this._index,
          slide: this._slides[this._index] || null,
          instance: this,
        });
      }
    }

    _emitAfterChange() {
      this._announceSlide();
      if (typeof this.options.afterChange === 'function') {
        this.options.afterChange({
          index: this._index,
          slide: this._slides[this._index] || null,
          instance: this,
        });
      }
    }

    _scheduleAfterChange(animate) {
      const duration = animate ? this._getEffectiveDuration() : 0;
      if (duration > 0 && animate) {
        this._pendingAfterChange = true;
      } else {
        this._emitAfterChange();
      }
    }

    goTo(index, animate = true) {
      if (this.options.disabled) return this;
      if (this._pointerId != null) return this;
      if (this._animating) {
        this._finishTransition();
      }

      const previousIndex = this._index;
      let targetIndex = index;

      if (this.options.loop) {
        if (index < 0) targetIndex = this._maxIndex;
        else if (index > this._maxIndex) targetIndex = 0;
        else targetIndex = index;
      } else {
        targetIndex = this._clampIndex(index);
      }

      this._index = targetIndex;
      this._applyPosition(animate);

      if (previousIndex !== this._index) {
        this._emitChange();
        this._scheduleAfterChange(animate);
      }

      return this;
    }

    next() {
      return this.goTo(this._index + this._getScrollStep());
    }

    prev() {
      return this.goTo(this._index - this._getScrollStep());
    }

    getIndex() {
      return this._index;
    }

    getSlideCount() {
      return this._slides.length;
    }

    update() {
      return this.refresh();
    }

    refresh() {
      this._collectSlides();
      if (this.options.dots && this._createdDots && this._dotsRoot) {
        this._rebuildDots();
      }
      this._remeasure();
      this._applyPosition(false);
      this._syncAutoplay();
      return this;
    }

    play() {
      if (!this.options.autoplay) {
        if (this._lastAutoplayInterval != null) {
          this.options.autoplay = this._lastAutoplayInterval;
        } else {
          this.options.autoplay = true;
        }
      }
      this._hoverPaused = false;
      this._focusPaused = false;
      this._syncAutoplay();
      return this;
    }

    pause() {
      this._clearAutoplayTimer();
      return this;
    }

    reset() {
      this.pause();
      this.goTo(this._initialIndex, false);
      this._syncAutoplay();
      return this;
    }

    setOption(key, value) {
      const previousAutoplay = this._getAutoplayInterval();

      if (key === 'slidesToShow') {
        this.options.slidesToShow = Math.max(1, parseInt(value, 10) || 1);
      } else if (key === 'slidesToScroll') {
        this.options.slidesToScroll = Math.max(1, parseInt(value, 10) || 1);
      } else if (key === 'gap') {
        this.options.gap = Math.max(0, Number(value) || 0);
      } else if (key === 'duration') {
        this.options.duration = Math.max(0, Number(value) || 0);
      } else if (key === 'easing') {
        this.options.easing = String(value || DEFAULTS.easing);
      } else if (key === 'interval') {
        this.options.interval = Math.max(0, Number(value) || DEFAULTS.interval);
      } else if (key === 'autoplay') {
        if (typeof value === 'number' && value > 0) {
          this._lastAutoplayInterval = value;
        }
        this.options.autoplay = value;
      } else if (key === 'index') {
        this.options.index = parseIndex(value, 0);
        this.goTo(this.options.index);
        return this;
      } else if (Object.prototype.hasOwnProperty.call(DEFAULTS, key)) {
        this.options[key] = value;
      } else {
        return this;
      }

      if (key === 'arrows' || key === 'dots') {
        this._syncControls();
      }
      if (key === 'pauseOnHover') {
        this._syncHoverListeners();
      }
      if (key === 'slidesToScroll' && this.options.dots) {
        this._rebuildDots();
      }

      this._syncCssVars();
      this._remeasure();
      this._applyPosition(false);
      this._syncDisabled();

      const nextAutoplay = this._getAutoplayInterval();
      if (previousAutoplay !== nextAutoplay) {
        this._syncAutoplay();
      }

      return this;
    }

    getOption(key) {
      return this.options[key];
    }

    enable() {
      this.options.disabled = false;
      this._syncDisabled();
      this._syncAutoplay();
      return this;
    }

    disable() {
      this.options.disabled = true;
      this.pause();
      this._syncDisabled();
      return this;
    }

    destroy() {
      if (this._destroyed) return;
      this._destroyed = true;

      this.pause();
      this._finishTransition();
      this._unbindEvents();
      this._clearDragState();

      this._track.style.transform = '';
      this._track.style.transition = '';

      if (this._createdArrows) {
        this._prevButton?.remove();
        this._nextButton?.remove();
      }
      if (this._createdDots && this._dotsRoot) {
        this._dotsRoot.remove();
      }
      if (this._ariaLiveEl) {
        this._ariaLiveEl.remove();
        this._ariaLiveEl = null;
      }

      this.el.classList.remove(CSS_CLASS, `${CSS_CLASS}-disabled`);
      this.el.removeAttribute('role');
      this.el.removeAttribute('aria-roledescription');
      this.el.removeAttribute('aria-label');
      this.el.style.removeProperty('--hcg-carousel-slides');
      this.el.style.removeProperty('--hcg-carousel-gap');
      this.el.style.removeProperty('--hcg-carousel-duration');
      this.el.style.removeProperty('--hcg-carousel-easing');

      this._slides.forEach((slide) => {
        slide.classList.remove('hcg-carousel-slide');
        slide.removeAttribute('role');
        slide.removeAttribute('aria-roledescription');
        slide.removeAttribute('aria-label');
        slide.removeAttribute('aria-hidden');
        slide.removeAttribute('tabindex');
        if ('inert' in slide) {
          slide.inert = false;
        }
      });

      delete this.el[INSTANCE_KEY];
      const instanceIndex = INSTANCES.indexOf(this);
      if (instanceIndex > -1) INSTANCES.splice(instanceIndex, 1);
    }

    get element() {
      return this.el;
    }
  }

  const createInstances = (target, options) => {
    const elements = toElements(target);
    if (!elements.length) {
      throw new Error(`${LIB_PREFIX}: element not found`);
    }

    const made = elements.map((element) => {
      if (element[INSTANCE_KEY]) {
        if (options) applyOptions(element[INSTANCE_KEY], options);
        return element[INSTANCE_KEY];
      }
      return new Carousel(element, options);
    });

    return made.length === 1 ? made[0] : made;
  };

  function HcgCarousel(element, options) {
    if (!(this instanceof HcgCarousel)) {
      return createInstances(element, options);
    }

    const resolved = typeof element === 'string'
      ? document.querySelector(element)
      : element;

    if (!resolved || resolved.nodeType !== 1) {
      throw new Error(`${LIB_PREFIX}: element not found`);
    }

    return new Carousel(resolved, options);
  }

  HcgCarousel.prototype = Carousel.prototype;
  Object.setPrototypeOf(HcgCarousel, Carousel);

  HcgCarousel.init = (root, options) => {
    const scope = root || (typeof document !== 'undefined' ? document : null);
    if (!scope?.querySelectorAll) return [];

    const nodes = [...scope.querySelectorAll(`.${CSS_CLASS}`)];
    if (scope.nodeType === 1 && scope.classList?.contains(CSS_CLASS)) {
      if (!nodes.includes(scope)) nodes.unshift(scope);
    }

    return nodes.map((element) => {
      if (element[INSTANCE_KEY]) {
        if (options) applyOptions(element[INSTANCE_KEY], options);
        return element[INSTANCE_KEY];
      }
      return new Carousel(element, options);
    });
  };

  HcgCarousel.get = (target) => {
    const element = resolveElement(target);
    return element && element[INSTANCE_KEY] ? element[INSTANCE_KEY] : null;
  };

  HcgCarousel.destroy = (target) => {
    const instance = HcgCarousel.get(target);
    if (!instance) return false;
    instance.destroy();
    return true;
  };

  HcgCarousel.reset = (target) => {
    const instance = HcgCarousel.get(target);
    if (!instance) return false;
    instance.reset();
    return true;
  };

  HcgCarousel.destroyAll = () => {
    INSTANCES.slice().forEach((instance) => instance.destroy());
  };

  HcgCarousel.version = VERSION;

  return HcgCarousel;
});
