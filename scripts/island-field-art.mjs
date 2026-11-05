// Delivery copies for the island, coastal schools, caves, realms and snow
// island. Full-size alpha is exact so existing frame bounds and hit masks hold.
// Never include player outfits, hand gear, close-up companions or text/UI.
const cultivation=[
 ...['bamboo-beetle','bramble-boar','frosthorn-fawn','lantern-moth','mirage-fox','mist-bat',
 'mountain-warden','quartz-crab','reed-toad','rockback-lizard','ruin-tortoise','scarlet-dragonfly',
 'stormhorn-guardian','thorn-knight','thunder-hawk'].map(id=>'cloudhaven-'+id+'-v1'),
 ...['bamboo-beetle','frosthorn-fawn','rockback-lizard'].map(id=>'cloudhaven-'+id+'-motion-v2'),
 ...['mist-bat','scarlet-dragonfly','thunder-hawk'].map(id=>'cloudhaven-'+id+'-flight-v2'),
 ...['cloud-owl','leaf-ray','sun-moth','sky-ray'].map(id=>'coastal-wildlife-v1/'+id+'-flight'),
 ...['vault-rune-beetle','vault-ember-salamander','vault-dust-pangolin','vault-prismroot-colossus',
 'cave-lantern','realm-forest-floor','realm-water-floor','realm-ruins-floor','realm-water-flowerbed',
 'explore-forest','explore-waterfall','explore-ruins','explore-ruins-open'].map(id=>id+'-v1'),
 'island-task-flowers-v2',
 ...['buildings-v2','camp-v1','cliff-ice-v1','frozen-lake-v2','ground-soft-v3','ground-v1','hall-stone-v2',
 'ice-crab-v1','ice-crab-walk-v2','ice-wolf-v1','ice-wolf-walk-v2','pine-v1','portal-v1','rock-v1',
 'snow-bat-v1','snow-bat-walk-v2','snow-king-v1','snow-king-walk-v2','snow-puff-v1','snow-puff-walk-v2'].map(id=>'snow-island/'+id),
];
export const fieldArt=Object.freeze([...cultivation.map(id=>'cultivation/'+id),'room/cloudhaven-story/warm-stone-v1','room/cloudhaven-story/soft-leaves-v1']);
