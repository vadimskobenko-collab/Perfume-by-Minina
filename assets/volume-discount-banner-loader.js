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

    try {
      // The .part files are binary slices of a WebP image, not Base64 text.
      const parts = await Promise.all(
        Array.from({ length: definition.count }, (_, index) =>
          fetch(
            new URL(definition.prefix + ".part" + (index + 1) + "?v=5", base),
            { cache: "no-cache" }
          ).then((response) => {
            if (!response.ok) {
              throw new Error("Banner image segment failed: " + definition.prefix + ".part" + (index + 1));
            }
            return response.arrayBuffer();
          })
        )
      );

      const total = parts.reduce((sum, part) => sum + part.byteLength, 0);
      const bytes = new Uint8Array(total);
      let offset = 0;
      for (const part of parts) {
        bytes.set(new Uint8Array(part), offset);
        offset += part.byteLength;
      }

      // Fail clearly rather than assigning corrupted data to the image.
      const isWebP =
        bytes.length >= 12 &&
        bytes[0] === 0x52 && bytes[1] === 0x49 &&
        bytes[2] === 0x46 && bytes[3] === 0x46 &&
        bytes[8] === 0x57 && bytes[9] === 0x45 &&
        bytes[10] === 0x42 && bytes[11] === 0x50;
      if (!isWebP) throw new Error("Reassembled banner is not a valid WebP: " + definition.prefix);

      const imageUrl = URL.createObjectURL(new Blob([bytes], { type: "image/webp" }));
      image.addEventListener("load", () => {
        image.classList.add("is-loaded");
        syncCarouselRatio();
      }, { once: true });
      image.addEventListener("error", () => {
        console.error("Browser could not render banner:", definition.prefix);
      }, { once: true });
      image.src = imageUrl;
      if (image.complete && image.naturalWidth > 0) image.classList.add("is-loaded");
    } catch (error) {
      console.error("Could not load banner:", definition.prefix, error);
    }
  }

  const track = document.getElementById("volumeCarouselTrack");
  const dots = Array.from(document.querySelectorAll(".volume-carousel-dot"));
  const carousel = document.getElementById("volumeCarousel");
  if (!track || dots.length !== 4 || !carousel) return;

  let active = 0;
  let timer = null;
  let touchStartX = 0;
  const syncCarouselRatio = (index = active) => {
    const slide = track.children[index];
    const image = slide && slide.querySelector("img");
    if (!image) {
      carousel.style.aspectRatio = "3 / 1";
      return;
    }
    const applyRatio = () => {
      if (index !== active || !image.naturalWidth || !image.naturalHeight) return;
      carousel.style.aspectRatio = image.naturalWidth + " / " + image.naturalHeight;
    };
    if (image.complete) applyRatio();
    else image.addEventListener("load", applyRatio, { once: true });
  };

  banners.forEach(loadBanner);

  const show = (index) => {
    active = (index + dots.length) % dots.length;
    track.style.transform = "translate3d(-" + (active * 100) + "%,0,0)";
    dots.forEach((dot, i) => {
      dot.classList.toggle("active", i === active);
      if (i === active) dot.setAttribute("aria-current", "true");
      else dot.removeAttribute("aria-current");
    });
    syncCarouselRatio(active);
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