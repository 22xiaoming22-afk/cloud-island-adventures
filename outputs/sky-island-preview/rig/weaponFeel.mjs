// Real-time tempo; the equipment renderer keeps its registered 0.7 pose clock.
const profiles={
 sword:{duration:.56,recoil:.42,stagger:.34,particles:7},
 heavy:{duration:.9,recoil:.9,stagger:.65,particles:12},
 staff:{duration:.64,recoil:.55,stagger:.42,particles:6},
 wind:{duration:.62,recoil:.18,stagger:.25,particles:5},
 music:{duration:.76,recoil:.15,stagger:.25,particles:5},
 magic:{duration:.72,recoil:.18,stagger:.3,particles:6},
};
export function weaponFeel(weapon){return profiles[weapon?.family]||profiles.sword;}
export function strikePoseClock(elapsed,duration){return Math.max(0,.7*(1-elapsed/duration));}
export function strikeEvents(strike,dt){
 const feel=weaponFeel(strike.weapon);strike.elapsed+=Math.max(0,dt);
 const sound=!strike.sounded&&strike.elapsed>=feel.duration*(strike.weapon?.kind==='sword'?.27:.46);
 const contact=!strike.resolved&&strike.elapsed>=feel.duration*.46;
 if(sound)strike.sounded=true;if(contact)strike.resolved=true;
 return {sound,contact,done:strike.elapsed>=feel.duration,pose:strikePoseClock(strike.elapsed,feel.duration)};
}
