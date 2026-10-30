import {mountJadeUI} from './jadeUI.mjs';
document.documentElement.dataset.gameTheme='ink-jade';
mountJadeUI();
// Prepare the small English subset before measuring canvas labels. Chinese
// subsets load on demand from local files when their characters appear.
if(document.fonts)await Promise.allSettled([document.fonts.load('700 18px Inter'),document.fonts.load('400 18px Inter')]);
