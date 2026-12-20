(() => {
  const script = document.currentScript;
  if (!script) return;
  const base = new URL(".", script.src);

  const banners = [
    { id: "volumePromoImage", encodedPrefix: "minina-generated-banner.webp.b64", count: 6 },
    { id: "volumeDeliveryImage", prefix: "minina-free-delivery.webp", count: 4 }
  ];

  function setImage(image, bytes, type) {
    const url = URL.createObjectURL(new Blob([bytes], { type }));
    image.addEventListener("load", () => image.classList.add("is-loaded"), { once: true });
    image.addEventListener("error", () => console.error("Browser could not render carousel banner"), { once: true });
    image.src = url;
    if (image.complete && image.naturalWidth > 0) image.classList.add("is-loaded");
  }

  async function loadBanner(definition) {
    const image = document.getElementById(definition.id);
    if (!image) return;

    try {
      if (definition.encodedPrefix) {
        const parts = await Promise.all(
          Array.from({ length: definition.count }, (_, index) =>
            fetch(
              new URL(definition.encodedPrefix + ".part" + (index + 1) + "?v=1", base),
              { cache: "no-cache" }
            ).then((response) => {
              if (!response.ok) throw new Error("Banner Base64 part failed: " + (index + 1));
              return response.text();
            })
          )
        );
        const encoded = parts.join("").replace(/\\s/g, "");
        const binary = atob(encoded);
        const bytes = new Uint8Array(binary.length);
        for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i);

        const isWebP =
          bytes.length >= 12 &&
          bytes[0] === 0x52 && bytes[1] === 0x49 &&
          bytes[2] === 0x46 && bytes[3] === 0x46 &&
          bytes[8] === 0x57 && bytes[9] === 0x45 &&
          bytes[10] === 0x42 && bytes[11] === 0x50;
        if (!isWebP) throw new Error("Generated first banner is not a valid WebP");
        const expectedLength = new DataView(bytes.buffer).getUint32(4, true) + 8;
        if (expectedLength !== bytes.length) throw new Error("Generated first banner is incomplete");
        setImage(image, bytes, "image/webp");
        return;
      }

      // Second slide remains on its original binary WebP fragments.
      const parts = await Promise.all(
        Array.from({ length: definition.count }, (_, index) =>
          fetch(
            new URL(definition.prefix + ".part" + (index + 1) + "?v=6", base),
            { cache: "no-cache" }
          ).then((response) => {
            if (!response.ok) throw new Error("Banner image segment failed: " + definition.prefix + ".part" + (index + 1));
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
      const isWebP =
        bytes.length >= 12 &&
        bytes[0] === 0x52 && bytes[1] === 0x49 &&
        bytes[2] === 0x46 && bytes[3] === 0x46 &&
        bytes[8] === 0x57 && bytes[9] === 0x45 &&
        bytes[10] === 0x42 && bytes[11] === 0x50;
      if (!isWebP) throw new Error("Reassembled delivery banner is not a valid WebP");
      const expectedLength = new DataView(bytes.buffer).getUint32(4, true) + 8;
      if (expectedLength !== bytes.length) throw new Error("Reassembled delivery banner is incomplete");
      setImage(image, bytes, "image/webp");
    } catch (error) {
      console.error("Could not load banner:", definition.id, error);
    }
  }

  banners.forEach(loadBanner);

  const track = document.getElementById("volumeCarouselTrack");
  const dots = Array.from(document.querySelectorAll(".volume-carousel-dot"));
  const carousel = document.getElementById("volumeCarousel");
  if (!track || !carousel || dots.length < 2 || dots.length !== track.children.length) return;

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