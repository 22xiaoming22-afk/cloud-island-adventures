const defaultBounds={left:200,right:200,above:220,below:90};
const finitePoint=p=>p&&Number.isFinite(p.x)&&Number.isFinite(p.y);
const validView=(width,height,zoom)=>Number.isFinite(width)&&Number.isFinite(height)&&width>0&&height>0&&Number.isFinite(zoom)&&zoom>0;

// Draw-only viewport checks. Projection, collision, movement and simulation
// remain authoritative even when an actor's complete painted bounds are away.
export function projectedVisible(p,width,height,zoom=1,bounds={}){
 if(!finitePoint(p)||!validView(width,height,zoom))return false;
 const {left=defaultBounds.left,right=defaultBounds.right,above=defaultBounds.above,below=defaultBounds.below}=bounds;
 if(![left,right,above,below].every(value=>Number.isFinite(value)&&value>=0))return false;
 return p.x+right*zoom>=0&&p.x-left*zoom<=width&&p.y+below*zoom>=0&&p.y-above*zoom<=height;
}

// Bounds include tails, raised wings, spell anticipation and labels, not just
// the feet. Large bosses must remain drawable while their head is on screen.
export function actorVisible(p,size,width,height,zoom=1,{flying=false}={}){
 if(!Number.isFinite(size)||size<=0)return false;
 return projectedVisible(p,width,height,zoom,{left:size+24,right:size+24,above:size*(flying?2.8:1.8)+32,below:size*.4+24});
}

// Match all six vertices in game.mjs roof(), not a guessed centre radius.
// Large multi-floor roofs may remain on screen with their ground centre away.
export function roofVisible(group,levels,project,zoom,width,height){
 if(!group||!validView(width,height,zoom)||![group.x,group.y,group.width,group.height,levels].every(Number.isFinite)||group.width<=0||group.height<=0||levels<1||typeof project!=='function')return false;
 const wx=group.width/2+.13,hy=group.height/2+.13,eave=59+(levels-1)*62,ridge=eave+Math.min(55,25+group.height*5);
 const vertices=[project(group.x-wx,group.y-hy,eave),project(group.x+wx,group.y-hy,eave),project(group.x+wx,group.y+hy,eave),project(group.x-wx,group.y+hy,eave),project(group.x-wx,group.y,ridge),project(group.x+wx,group.y,ridge)];
 if(!vertices.every(finitePoint))return false;
 const margin=12*zoom,minX=Math.min(...vertices.map(p=>p.x))-margin,maxX=Math.max(...vertices.map(p=>p.x))+margin,minY=Math.min(...vertices.map(p=>p.y))-margin,maxY=Math.max(...vertices.map(p=>p.y))+margin;
 // Preserve edge-touching strokes despite tiny projection rounding errors.
 const epsilon=1e-7;
 return maxX>=-epsilon&&minX<=width+epsilon&&maxY>=-epsilon&&minY<=height+epsilon;
}
