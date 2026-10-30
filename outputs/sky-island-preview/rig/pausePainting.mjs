// A paused map needs one still frame, not sixty complete redraws per second.
// Resizing or resuming invalidates it; this never advances simulation time.
export function createPausePainting(){let fresh=false;return{
 invalidate(){fresh=false;},
 shouldPaint(paused){if(!paused){fresh=false;return true;}if(fresh)return false;fresh=true;return true;}
};}
