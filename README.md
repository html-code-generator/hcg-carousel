# hcg-carousel - JavaScript Carousel Library

A lightweight, zero-dependency JavaScript carousel for image sliders, product galleries, testimonials, and card rows. Touch swipe, autoplay, loop, arrows, dot navigation, multiple visible slides, and keyboard support.

![hcg-carousel image slider with arrows, dots, and swipe](https://raw.githubusercontent.com/html-code-generator/hcg-carousel/main/carousel.webp)

- **npm:** [npmjs.com/package/hcg-carousel](https://www.npmjs.com/package/hcg-carousel)
- **Documentation and demo:** [html-code-generator.com/javascript/carousel-library](https://www.html-code-generator.com/javascript/carousel-library)

## Features

- Zero dependencies - one small JS file and companion CSS
- Touch and pointer swipe on mobile and desktop
- Autoplay with pause on hover and pause on focus
- Loop or linear mode with disabled arrows at ends
- Show multiple slides at once with configurable gap and `slidesToScroll`
- `update()` / `refresh()` after dynamic DOM changes
- `afterChange` callback and `aria-live` announcements
- Auto-generated or custom arrow and dot controls (per-page dots when showing multiple slides)
- Instance API: `goTo()`, `next()`, `prev()`, `play()`, `pause()`, `reset()`, `refresh()`
- React-friendly - create in `useEffect`, call `destroy()` on unmount

## Demo

See the live **documentation and interactive demo** on the website:

**[https://www.html-code-generator.com/javascript/carousel-library](https://www.html-code-generator.com/javascript/carousel-library)**

Open [`index.html`](index.html) in this repository for a local demo page.

## Install

### Download

```html
<link rel="stylesheet" href="hcg-carousel.css">
<script src="hcg-carousel.js"></script>
```

### CDN

```html
<link rel="stylesheet" href="https://cdn.jsdelivr.net/npm/hcg-carousel@1/hcg-carousel.css">
<script src="https://cdn.jsdelivr.net/npm/hcg-carousel@1/hcg-carousel.js"></script>
```

### npm

```bash
npm install hcg-carousel
```

```js
import HcgCarousel from "hcg-carousel";
import "hcg-carousel/hcg-carousel.css";
```

## Basic usage

```html
<div id="hero-carousel" class="hcg-carousel">
  <div class="hcg-carousel-viewport">
    <div class="hcg-carousel-track">
      <div class="slide">Slide 1</div>
      <div class="slide">Slide 2</div>
      <div class="slide">Slide 3</div>
    </div>
  </div>
</div>
```

```js
const carousel = HcgCarousel("#hero-carousel", {
  autoplay: 4000,
  loop: true,
});

// Or declarative:
HcgCarousel.init();
```

## More documentation

Full API reference, live demos, options tables, React notes, and styling guide:

**[www.html-code-generator.com/javascript/carousel-library](https://www.html-code-generator.com/javascript/carousel-library)**

- **npm:** [npmjs.com/package/hcg-carousel](https://www.npmjs.com/package/hcg-carousel)

## License

MIT
