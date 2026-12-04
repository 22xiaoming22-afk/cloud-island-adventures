import type {Metadata} from 'next';
import {PRIVACY_POLICY_APPROVED,SITE_INDEXING_ENABLED} from './site-indexing.mjs';
import {frequentlyAskedQuestions} from './faq';
export {SITE_INDEXING_ENABLED} from './site-indexing.mjs';

// Public brand data only. Never derive search/share URLs from a request, an
// account, a save slot or environment credentials.
export const SITE_ORIGIN='https://skysprig.com';
export const SITE_NAME='雲島冒險記 Skysprig';
export const SITE_DESCRIPTION='從聽單字、看圖片開始，零基礎也能玩的兒童英文冒險遊戲。探索空島、結識 60 多隻靈寵，學過的英文會在冒險裡反覆出現。無廣告、無課金。';
const HOME=SITE_ORIGIN+'/';
const TITLE='雲島冒險記 Skysprig｜零基礎兒童英文遊戲，4–10 歲邊玩邊學';
const SHARE=SITE_ORIGIN+'/share-image';
const MARKETING_PATHS=['/','/about','/announcements','/privacy'] as const;

export function approvedMarketingPaths(){
 return MARKETING_PATHS.filter(path=>path!=='/privacy'||PRIVACY_POLICY_APPROVED);
}

export function canIndexMarketingPath(path:string):boolean{
 return SITE_INDEXING_ENABLED&&approvedMarketingPaths().some(approved=>approved===path);
}

function marketingRobots(path:string):Metadata['robots']{
 return canIndexMarketingPath(path)
  ?{index:true,follow:true,googleBot:{index:true,follow:true,'max-image-preview':'large','max-snippet':-1,'max-video-preview':-1}}
  :{index:false,follow:false,googleBot:{index:false,follow:false}};
}

export function marketingPageMetadata(path:'/about'|'/announcements'|'/privacy',title:string,description:string):Metadata{
 return {title,description,alternates:{canonical:SITE_ORIGIN+path},robots:marketingRobots(path)};
}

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
  robots:marketingRobots('/'),
  openGraph:{
   type:'website',url:HOME,siteName:SITE_NAME,locale:'zh_TW',
   title:TITLE,description:SITE_DESCRIPTION,
   images:[{url:SHARE,width:1200,height:630,type:'image/png',alt:'雲島冒險記 Skysprig：雲間仙宮與靈寵冒險世界'}],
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
   {'@type':'FAQPage','@id':HOME+'#faq',url:HOME+'#faq',inLanguage:'zh-Hant',isPartOf:{'@id':HOME+'#webpage'},
    mainEntity:frequentlyAskedQuestions.map(({question,answer})=>({'@type':'Question',name:question,acceptedAnswer:{'@type':'Answer',text:answer}}))},
  ],
 };
}

export function serializeJsonLd(value:unknown):string{
 return JSON.stringify(value).replace(/</g,'\\u003c').replace(/\u2028/g,'\\u2028').replace(/\u2029/g,'\\u2029');
}
