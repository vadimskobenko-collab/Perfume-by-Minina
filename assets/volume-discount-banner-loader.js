(() => {
  const script = document.currentScript;
  if (!script) return;
  const base = new URL(".", script.src);
  const files = [
    "volume-discount-banner.webp.part1",
    "volume-discount-banner.webp.part2",
    "volume-discount-banner.webp.part3",
    "volume-discount-banner.webp.part4"
  ];
  Promise.all(files.map(async (name) => {
    const response = await fetch(new URL(name, base), { cache: "no-cache" });
    if (!response.ok) throw new Error("Banner image segment failed: " + name);
    return response.arrayBuffer();
  })).then((parts) => {
    const imageBytes = new Uint8Array(parts.reduce((sum, part) => sum + part.byteLength, 0));
    let offset = 0;
    for (const part of parts) {
      imageBytes.set(new Uint8Array(part), offset);
      offset += part.byteLength;
    }
    const imageUrl = URL.createObjectURL(new Blob([imageBytes], { type: "image/webp" }));
    document.querySelectorAll("img.volume-promo").forEach((image) => {
      image.addEventListener("load", () => {
        image.classList.add("is-loaded");
      }, { once: true });
      image.src = imageUrl;
      if (image.complete && image.naturalWidth > 0) {
        image.classList.add("is-loaded");
      }
    });
  }).catch((error) => console.error("Could not load volume discount banner:", error));
})();