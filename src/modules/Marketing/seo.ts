import type {Metadata} from 'next';
import {SITE_INDEXING_ENABLED} from './site-indexing.mjs';
export {SITE_INDEXING_ENABLED} from './site-indexing.mjs';

// Public brand data only. Never derive search/share URLs from a request, an
// account, a save slot or environment credentials.
export const SITE_ORIGIN='https://skysprig.com';
export const SITE_NAME='雲島冒險記 Skysprig';
export const SITE_DESCRIPTION='《雲島冒險記 Skysprig》是一個適合親子探索的冒險世界：認識靈獸朋友、探索空島、打造自己的家，讓英文自然融入故事與任務。目前採邀請制預覽，線上即時口說尚未開放。';
const HOME=SITE_ORIGIN+'/';
const TITLE='雲島冒險記 Skysprig｜空島探索與靈獸冒險';
const SHARE=SITE_ORIGIN+'/share-image';

export function rootMetadata():Metadata{
 return {
  metadataBase:new URL(SITE_ORIGIN),
  applicationName:SITE_NAME,
  title:{default:SITE_NAME,template:'%s｜Skysprig'},
  description:SITE_DESCRIPTION,
  robots:{index:false,follow:false,googleBot:{index:false,follow:false}},
  formatDetection:{telephone:false,address:false,email:false},
 };
}

export function homeMetadata():Metadata{
 return {
  title:{absolute:TITLE},
  description:SITE_DESCRIPTION,
  alternates:{canonical:HOME},
  robots:SITE_INDEXING_ENABLED
   ?{index:true,follow:true,googleBot:{index:true,follow:true,'max-image-preview':'large','max-snippet':-1,'max-video-preview':-1}}
   :{index:false,follow:false,googleBot:{index:false,follow:false}},
  openGraph:{
   type:'website',url:HOME,siteName:SITE_NAME,locale:'zh_TW',
   title:TITLE,description:SITE_DESCRIPTION,
   images:[{url:SHARE,width:1200,height:630,type:'image/png',alt:'雲島冒險記 Skysprig：雲間仙宮與靈獸冒險世界'}],
  },
  twitter:{card:'summary_large_image',title:TITLE,description:SITE_DESCRIPTION,images:[{url:SHARE,alt:'雲島冒險記 Skysprig'}]},
 };
}

export function siteJsonLd(){
 return {
  '@context':'https://schema.org',
  '@graph':[
   {'@type':'WebSite','@id':HOME+'#website',url:HOME,name:SITE_NAME,alternateName:['雲島冒險記','Skysprig'],description:SITE_DESCRIPTION,inLanguage:['zh-Hant','en']},
   {'@type':'WebPage','@id':HOME+'#webpage',url:HOME,name:TITLE,description:SITE_DESCRIPTION,inLanguage:'zh-Hant',isPartOf:{'@id':HOME+'#website'}},
  ],
 };
}

export function serializeJsonLd(value:unknown):string{
 return JSON.stringify(value).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
}

/** Indexing policy only; this must never be used as an authorization gate. */
export function isPrivateSeoPath(value:unknown):boolean{
 if(typeof value!=='string'||!value.startsWith('/'))return true;
 let pathname=value;
 try{for(let i=0;i<3;i++){const next=decodeURIComponent(pathname);if(next===pathname)break;pathname=next;}}catch{return true;}
 return /^\/(?:login|signup|forgot-password|account|play|room|labs|parents|island|api|auth)(?:\/|$)/i.test(pathname);
}
