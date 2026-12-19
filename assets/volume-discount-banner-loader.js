(() => {
  const script = document.currentScript;
  if (!script) return;
  const base = new URL(".", script.src);

  const banners = [
    { id: "volumePromoImage", prefix: "minina-volume-discount.webp", count: 4 },
    { id: "volumeDeliveryImage", prefix: "minina-free-delivery.webp", count: 4 }
  ];

  async function loadBanner(definition) {
    const image = document.getElementById(definition.id);
    if (!image) return;

    // Repository parts contain Base64 text, not raw image bytes.
    const encodedParts = await Promise.all(
      Array.from({ length: definition.count }, (_, index) =>
        fetch(new URL(definition.prefix + ".part" + (index + 1) + "?v=3", base), { cache: "no-cache" })
          .then((response) => {
            if (!response.ok) throw new Error("Banner image segment failed: " + definition.prefix + ".part" + (index + 1));
            return response.text();
          })
      )
    );

    const encoded = encodedParts.join("").replace(/\\s/g, "");
    const binary = atob(encoded);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

    const imageUrl = URL.createObjectURL(new Blob([bytes], { type: "image/webp" }));
    image.addEventListener("load", () => image.classList.add("is-loaded"), { once: true });
    image.addEventListener("error", () => console.error("Decoded banner is not a valid WebP:", definition.prefix), { once: true });
    image.src = imageUrl;
    if (image.complete && image.naturalWidth > 0) image.classList.add("is-loaded");
  }

  Promise.all(banners.map((banner) =>
    loadBanner(banner).catch((error) => console.error("Could not load banner:", banner.prefix, error))
  ));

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