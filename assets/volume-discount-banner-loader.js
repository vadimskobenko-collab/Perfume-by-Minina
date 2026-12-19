(() => {
  const script = document.currentScript;
  if (!script) return;
  const base = new URL(".", script.src);

  const banners = [
    { id: "volumePromoImage", file: "minina-volume-discount.webp", version: "1" },
    { id: "volumeDeliveryImage", file: "minina-free-delivery.webp", version: "1" }
  ];

  banners.forEach(({ id, file, version }) => {
    const image = document.getElementById(id);
    if (!image) return;
    image.addEventListener("load", () => image.classList.add("is-loaded"), { once: true });
    image.src = new URL(file + "?v=" + version, base).href;
    if (image.complete && image.naturalWidth > 0) image.classList.add("is-loaded");
  });

  const track = document.getElementById("volumeCarouselTrack");
  const dots = Array.from(document.querySelectorAll(".volume-carousel-dot"));
  const carousel = document.getElementById("volumeCarousel");
  if (!track || dots.length !== 4 || !carousel) return;

  let active = 0;
  let timer = null;
  let touchStartX = 0;
  const show = (index) => {
    active = (index + dots.length) % dots.length;
    track.style.transform = "translate3d(-" + (active * 100) + "%,0,0)";
    dots.forEach((dot, i) => {
      dot.classList.toggle("active", i === active);
      if (i === active) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
  };
  const restart = () => {
    if (timer) clearInterval(timer);
    timer = setInterval(() => show(active + 1), 5000);
  };
  dots.forEach((dot, i) => dot.addEventListener("click", () => { show(i); restart(); }));
  carousel.addEventListener("touchstart", (event) => {
    touchStartX = event.changedTouches[0].clientX;
  }, { passive: true });
  carousel.addEventListener("touchend", (event) => {
    const delta = event.changedTouches[0].clientX - touchStartX;
    if (Math.abs(delta) > 40) { show(active + (delta < 0 ? 1 : -1)); restart(); }
  }, { passive: true });
  show(0);
  restart();
})();