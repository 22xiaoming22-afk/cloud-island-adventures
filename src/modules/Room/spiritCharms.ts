export const SPIRIT_CHARMS = ["firefly-charm", "blossom-charm", "snow-charm", "leaf-charm", "star-circle", "lotus-circle", "cloud-circle", "flame-circle", "sun-mandala", "moon-mandala", "jade-mandala", "gold-halo", "moon-halo", "jade-halo"];
export function createSpiritCharm(id: string) {
  const layer = document.createElement("span");
  layer.className = `storybook-gear spirit-charm spirit-charm--${id}`;
  layer.setAttribute("aria-hidden", "true");
  if (id.endsWith("-mandala") || id.endsWith("-halo")) {
    layer.classList.add(id.endsWith("-halo") ? "spirit-charm--halo" : "spirit-charm--mandala");
    const ring = document.createElement("span");
    ring.className = "spirit-sky-ring";
    layer.append(ring);
    return layer;
  }
  if (id.endsWith("-circle")) {
    layer.classList.add("spirit-charm--floor");
    const disc = document.createElement("span");
    disc.className = "spirit-floor-disc";
    for (let i = 0; i < 12; i++) {
      const petal = document.createElement("b");
      petal.style.setProperty("--angle", `${i * 30}deg`);
      disc.append(petal);
    }
    layer.append(disc);
    return layer;
  }
  for (let i=0;i<12;i++) {
    const mote=document.createElement("i");
    // Keep the face clear: particles live on either side, not in the center.
    mote.style.left=`${i%2===0 ? 9+(i*7)%15 : 77+(i*3)%14}%`;
    mote.style.top=`${18+(i*17)%72}%`;
    mote.style.animationDelay=`${-i*.63}s`;
    layer.append(mote);
  }
  return layer;
}
