export const heroSlides = [
  {
    title: 'Explore Our Premium Collection',
    subtitle: 'Men\'s Products',
    description: 'Performance-driven silhouettes, luxurious finishes, and a refined shopping experience.',
    image: 'https://images.unsplash.com/photo-1542291026-7eec264c27ff?auto=format&fit=crop&w=1600&q=80',
  },
  {
    title: 'Engineered for Motion',
    subtitle: 'Best Sellers',
    description: 'Discover iconic sneakers made for comfort, style, and repeat wear.',
    image: 'https://images.unsplash.com/photo-1525966222134-fcfa99b8ae77?auto=format&fit=crop&w=1600&q=80',
  },
  {
    title: 'Luxury Everyday Comfort',
    subtitle: 'New Arrivals',
    description: 'Fresh drops in premium materials with polished details and responsive cushioning.',
    image: 'https://images.unsplash.com/photo-1603808033192-082d6919d3e1?auto=format&fit=crop&w=1600&q=80',
  },
  {
    title: 'Streetwear Refined',
    subtitle: 'Trending Products',
    description: 'Sharp, versatile, and made for a modern wardrobe.',
    image: 'https://images.unsplash.com/photo-1514989940723-e8e51635b782?auto=format&fit=crop&w=1600&q=80',
  },
];

export function renderHeroSlider({ slides = heroSlides, mount, dotsMount, prevButton, nextButton, onShopNow } = {}) {
  if (!mount || !dotsMount) {
    return null;
  }

  let index = 0;
  let timer = null;

  function render() {
    mount.innerHTML = slides
      .map((slide, slideIndex) => `
        <article class="slide ${slideIndex === index ? 'active' : ''}" style="background-image:url('${slide.image}')" aria-hidden="${slideIndex !== index}"></article>
      `)
      .join('');

    dotsMount.innerHTML = slides
      .map((slide, slideIndex) => `<button class="dot ${slideIndex === index ? 'active' : ''}" aria-label="Go to slide ${slideIndex + 1}"></button>`)
      .join('');

    dotsMount.querySelectorAll('.dot').forEach((dot, dotIndex) => {
      dot.addEventListener('click', () => {
        index = dotIndex;
        render();
      });
    });
  }

  function goTo(nextIndex) {
    index = (nextIndex + slides.length) % slides.length;
    render();
  }

  function start() {
    stop();
    timer = window.setInterval(() => goTo(index + 1), 3600);
  }

  function stop() {
    if (timer) window.clearInterval(timer);
  }

  render();
  start();

  if (prevButton) {
    prevButton.addEventListener('click', () => goTo(index - 1));
  }

  if (nextButton) {
    nextButton.addEventListener('click', () => goTo(index + 1));
  }

  if (typeof onShopNow === 'function') {
    onShopNow(slides[index]);
  }

  return {
    goTo,
    start,
    stop,
    getCurrentSlide: () => slides[index],
  };
}
