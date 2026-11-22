export function catalogueThumbnail(source: string): string | null {
  const asset = /^\/assets\/((?:room\/(?:backgrounds|companions)|cultivation)\/[a-z0-9_-][\w/-]*)\.(?:png|webp|jpe?g)$/i.exec(source);
  return asset ? `/assets/room/catalog-card-v1/${asset[1]}.webp` : null;
}
