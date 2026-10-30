// Small picture previews, not new world sprites. Original friends use their
// local portraits; the bridge and flower previews are code-native illustrations.
const pictures={
 bridge:'<svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg"><rect width="240" height="160" rx="24" fill="#e7eee0"/><path d="M0 117Q55 75 118 109T240 98V160H0" fill="#80bdc5"/><path d="M0 132Q55 96 120 126T240 117" fill="none" stroke="#bde5df" stroke-width="5"/><path d="M27 118Q120 30 213 118L201 133Q120 59 39 133Z" fill="#b7884e" stroke="#6f5436" stroke-width="4"/><path d="M37 103Q120 30 203 103" fill="none" stroke="#745538" stroke-width="9" stroke-linecap="round"/><path d="M37 103V125M63 81V104M91 65V86M120 60V79M149 65V86M177 81V104M203 103V125" stroke="#986c3c" stroke-width="7" stroke-linecap="round"/><path d="M52 121L62 105M77 101L82 91M106 88V79M133 88V79M161 101L155 91M187 121L176 105" stroke="#dbc095" stroke-width="3"/><path d="M18 132L13 111M18 132L29 116M219 129L225 104M219 129L210 110" stroke="#5e8954" stroke-width="4" stroke-linecap="round"/></svg>',
 garden:'<svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg"><rect width="240" height="160" rx="24" fill="#edf0db"/><ellipse cx="120" cy="136" rx="88" ry="13" fill="#d2c297"/><path d="M74 135V85M109 133V72M146 134V89" stroke="#629357" stroke-width="6" stroke-linecap="round"/><path d="M74 111Q49 88 55 113Q60 126 74 126M109 109Q138 86 131 112Q126 125 109 127M146 115Q123 92 125 114Q131 128 146 129" fill="#85ad68"/><g fill="#eebd67"><circle cx="74" cy="77" r="12"/><circle cx="62" cy="87" r="12"/><circle cx="86" cy="87" r="12"/><circle cx="74" cy="99" r="12"/></g><g fill="#dc96a8"><circle cx="109" cy="64" r="12"/><circle cx="97" cy="74" r="12"/><circle cx="121" cy="74" r="12"/><circle cx="109" cy="86" r="12"/></g><g fill="#c5bbdd"><circle cx="146" cy="81" r="12"/><circle cx="134" cy="91" r="12"/><circle cx="158" cy="91" r="12"/><circle cx="146" cy="103" r="12"/></g><g fill="#fff2bc"><circle cx="74" cy="87" r="7"/><circle cx="109" cy="74" r="7"/><circle cx="146" cy="91" r="7"/></g><path d="M171 57Q167 34 187 37Q209 41 201 62" fill="none" stroke="#719ca1" stroke-width="7"/><path d="M171 55L199 56L199 101Q183 111 167 99Z" fill="#8cc2c4" stroke="#5c8c93" stroke-width="3"/><path d="M172 71L155 56L148 59L170 87" fill="#8cc2c4" stroke="#5c8c93" stroke-width="3"/><path d="M151 63Q145 75 141 75M145 67Q136 79 132 78" fill="none" stroke="#8abec9" stroke-width="3" stroke-linecap="round"/></svg>',
 friend:'<svg viewBox="0 0 240 160" xmlns="http://www.w3.org/2000/svg"><rect width="240" height="160" rx="24" fill="#e7eee0"/><path d="M120 124C66 94 59 61 82 47C98 37 112 45 120 56C128 45 142 37 158 47C181 61 174 94 120 124Z" fill="#d7a563"/><path d="M97 62Q87 57 80 67" fill="none" stroke="#ffe6b7" stroke-width="5" stroke-linecap="round"/></svg>'
};

const squareScenes=new Set(['moon-bunny','stone-cub','leaf-deer','cloud-fox'].map(name=>`/assets/cultivation/${name}.png`));
// Respect the artwork's actual presentation, not a wide fixed-height banner.
// Unknown and transparent friends are deliberately never cropped by default.
export function questArtworkSpec(entry={}){
 if(entry.crop&&entry.image)return{mode:'sprite',aspect:'1',fit:'contain'};
 if(!entry.image)return{mode:'illustration',aspect:'3 / 2',fit:'contain'};
 const portrait=entry.image==='/assets/cultivation/cloud-pup.png';
 const scene=squareScenes.has(entry.image)||entry.imageFit==='cover';
 const fit=['cover','contain'].includes(entry.imageFit)?entry.imageFit:portrait||scene?'cover':'contain';
 return{mode:portrait?'portrait':scene&&fit==='cover'?'scene':'cutout',aspect:portrait?'2 / 3':'1',fit};
}
export function createQuestArtwork(entry){
 const spec=questArtworkSpec(entry),picture=document.createElement('div');picture.className='quest-picture quest-picture-'+spec.mode;picture.style.aspectRatio=spec.aspect;picture.setAttribute('role','img');picture.setAttribute('aria-label',entry.friend?.name?entry.friend.name+' · '+entry.name:entry.name||'Your friend');
 if(entry.image){
  if(entry.crop){const {columns=2,rows=2,column=0,row=0}=entry.crop,frame=document.createElement('div');frame.className='quest-sprite-frame';frame.style.backgroundImage=`url("${entry.image}")`;frame.style.backgroundSize=`${columns*100}% ${rows*100}%`;frame.style.backgroundPosition=`${columns>1?column/(columns-1)*100:0}% ${rows>1?row/(rows-1)*100:0}%`;picture.className+=' quest-picture-crop';picture.append(frame);}
  else{const image=document.createElement('img');image.src=entry.image;image.alt='';image.loading='lazy';image.decoding='async';image.draggable=false;image.style.objectFit=spec.fit;picture.append(image);}
 }else picture.innerHTML=pictures[entry.picture]||pictures.friend;
 return picture;
}
