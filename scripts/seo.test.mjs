import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {createRequire} from 'node:module';
import {fileURLToPath,pathToFileURL} from 'node:url';

// Install as scripts/seo.test.mjs. The /tmp draft resolves the project cwd.
// Every Auth response, browser state and environment below is synthetic.
const adjacentRoot=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const root=fs.existsSync(path.join(adjacentRoot,'src/modules/Marketing/seo.ts'))?adjacentRoot:process.cwd();
const require=createRequire(path.join(root,'package.json'));
const ts=require('typescript'),React=require('react'),{renderToStaticMarkup}=require('react-dom/server');
const {NextRequest,NextResponse}=require('next/server');
const ORIGIN='https://skysprig.com',HOME=ORIGIN+'/',SHARE=ORIGIN+'/share-image';
const read=relative=>fs.readFileSync(path.join(root,relative),'utf8');
const policy=await import(pathToFileURL(path.join(root,'src/modules/ParentAccess/policy.mjs')).href);
const indexing=await import(pathToFileURL(path.join(root,'src/modules/Marketing/site-indexing.mjs')).href);
const normalize=value=>JSON.parse(JSON.stringify(value));
const absolute=(value,base=HOME)=>new URL(value instanceof URL?value.href:value,base).href;

function sourcePath(name,owner){
 const base=name.startsWith('@/')?path.join(root,'src',name.slice(2)):path.resolve(path.dirname(owner),name);
 const result=[base,base+'.ts',base+'.tsx',base+'.mjs'].find(file=>fs.existsSync(file)&&fs.statSync(file).isFile());
 if(!result)throw Error('Unexpected SEO source import: '+name);
 return result;
}
function fixture({env={NODE_ENV:'production',CLOUD_ISLAND_NETWORK_PREVIEW:'1'},response=null,allowGame=false,speaking=true,indexingFlags=indexing}={}){
 const calls=[],cache=new Map();
 function localAsset(input){
  const absolutePath=path.resolve(input instanceof URL?fileURLToPath(input):String(input));
  if(!absolutePath.startsWith(path.join(root,'public')+path.sep))throw Error('SEO attempted to read outside public assets: '+absolutePath);
  calls.push(['asset',path.relative(root,absolutePath)]);return fs.readFileSync(absolutePath);
 }
 class SyntheticImageResponse extends Response{
  constructor(element,options={}){
   calls.push(['image',element,options]);
   const headers=new Headers(options.headers);headers.set('Content-Type','image/png');
   super(new Uint8Array([137,80,78,71,13,10,26,10]),{status:200,headers});
  }
 }
 function load(relative){
  const filename=path.isAbsolute(relative)?relative:path.join(root,relative);
  if(cache.has(filename))return cache.get(filename).exports;
  const source=fs.readFileSync(filename,'utf8'),compiled=ts.transpileModule(source,{fileName:filename,reportDiagnostics:true,compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,jsx:ts.JsxEmit.ReactJSX,esModuleInterop:true}});
  assert.deepEqual((compiled.diagnostics??[]).filter(d=>d.category===ts.DiagnosticCategory.Error),[],filename);
  const module={exports:{}};cache.set(filename,module);
  function imported(name){
   if(name==='server-only')return{};
   if(name==='@/modules/ParentAccess/speakingAccess')return{async speakingRequestContext(){return{allowed:speaking,finish:value=>value};}};
   if(name==='@/modules/Operations/coinMicrophone')return{async allowCoinMicrophone(){return false;}};
   if(name.endsWith('/policy.mjs'))return policy;
   if(name.endsWith('/site-indexing.mjs'))return indexingFlags;
   if(name==='next/navigation')return{notFound(){throw Error('NEXT_HTTP_ERROR_FALLBACK;404');}};
   if(name==='react'||name==='react/jsx-runtime')return require(name);
   if(name==='next/server')return{NextRequest,NextResponse};
   if(name==='next/og')return{ImageResponse:SyntheticImageResponse};
   if(name==='next/link')return{__esModule:true,default:({prefetch,replace,scroll,...props})=>React.createElement('a',props)};
   if(name==='next/image')return{__esModule:true,default:({priority,fill,quality,unoptimized,...props})=>React.createElement('img',props)};
   if(name==='@/modules/ParentAccess/requests')return{async authorizeParentRequest(request){calls.push(['authorize',request]);if(!response)throw Error('Unexpected Auth in public SEO');return{response};}};
   if(name==='@/modules/ParentAccess/ParentGameBoundary'){
    if(!allowGame)throw Error('Public SEO must not mount the game boundary');
    return{ParentGameBoundary:({children})=>React.createElement('section',{},children)};
   }
   if(name==='@/modules/Adventure/OriginalAdventure'){
    if(!allowGame)throw Error('Public SEO must not import the game');
    return{OriginalAdventure:()=>React.createElement('p',{},'Synthetic game')};
   }
   if(name==='node:fs/promises'||name==='fs/promises')return{readFile:async input=>localAsset(input)};
   if(name==='node:fs'||name==='fs')return{readFileSync:localAsset};
   if(name==='node:path'||name==='path')return path;
   if(name==='node:url'||name==='url')return{fileURLToPath};
   if(name.endsWith('.module.css'))return{__esModule:true,default:new Proxy({},{get:(_,key)=>String(key)})};
   if(name.endsWith('.css'))return{};
   if(name==='next/headers'||name.startsWith('@supabase/')||/\/modules\/(?:Save|Speaking)\//.test(name)||/ParentAccess\/(?:server|AccountPages)/.test(name))throw Error('SEO cannot import Auth, saved progress or microphone clients: '+name);
   if(name.startsWith('@/')||name.startsWith('.'))return load(sourcePath(name,filename));
   throw Error('Unexpected SEO dependency: '+name);
  }
  const executable=compiled.outputText.replace(/\bimport\.meta\.url\b/g,JSON.stringify(pathToFileURL(filename).href));
  vm.runInNewContext(executable,{module,exports:module.exports,require:imported,URL,URLSearchParams,Headers,Request,Response,TextEncoder,TextDecoder,Uint8Array,ArrayBuffer,Buffer,Map,Set,process:{env,cwd:()=>root},console,fetch(){throw Error('External network forbidden during SEO verification');},get localStorage(){throw Error('No real browser saves');},get indexedDB(){throw Error('No real browser database');}},{filename});
  return module.exports;
 }
 return{load,calls,render:async(file,props={})=>renderToStaticMarkup(await load(file).default(props))};
}
const seo=()=>fixture().load('src/modules/Marketing/seo.ts');

test('SEO constants describe the public brand and never depend on Auth, browser state or the request host',()=>{
 const f=fixture(),module=f.load('src/modules/Marketing/seo.ts');
 assert.equal(module.SITE_ORIGIN,ORIGIN);assert.equal(module.SITE_NAME,'雲島冒險記 Skysprig');
 assert.equal(indexing.SITE_INDEXING_ENABLED,false);assert.equal(module.SITE_INDEXING_ENABLED,indexing.SITE_INDEXING_ENABLED);
 const parsed=ts.createSourceFile('site-indexing.mjs',read('src/modules/Marketing/site-indexing.mjs'),ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 const flag=parsed.statements.filter(ts.isVariableStatement).find(statement=>statement.modifiers?.some(modifier=>modifier.kind===ts.SyntaxKind.ExportKeyword)&&statement.declarationList.declarations.some(declaration=>ts.isIdentifier(declaration.name)&&declaration.name.text==='SITE_INDEXING_ENABLED'));
 assert.ok(flag,'indexing hold must be an explicit exported source constant');assert.ok(flag.declarationList.flags&ts.NodeFlags.Const);
 assert.equal(flag.declarationList.declarations.find(declaration=>declaration.name.text==='SITE_INDEXING_ENABLED').initializer?.kind,ts.SyntaxKind.FalseKeyword,'environment values or calculated expressions must never silently enable indexing');
 const seoSource=ts.createSourceFile('seo.ts',read('src/modules/Marketing/seo.ts'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 assert.ok(seoSource.statements.some(statement=>ts.isImportDeclaration(statement)&&statement.moduleSpecifier.text.endsWith('/site-indexing.mjs')),'SEO must import the one shared flag');
 assert.ok(!seoSource.statements.filter(ts.isVariableStatement).some(statement=>statement.declarationList.declarations.some(declaration=>ts.isIdentifier(declaration.name)&&declaration.name.text==='SITE_INDEXING_ENABLED')),'SEO must re-export, not duplicate, the source flag');
 const declaration=ts.createSourceFile('site-indexing.d.mts',read('src/modules/Marketing/site-indexing.d.mts'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
 const type=declaration.statements.filter(ts.isVariableStatement).flatMap(statement=>[...statement.declarationList.declarations]).find(value=>value.name.text==='SITE_INDEXING_ENABLED');assert.equal(type?.type?.kind,ts.SyntaxKind.BooleanKeyword);
 assert.doesNotMatch(read('src/modules/Marketing/site-indexing.mjs'),/process\.env|fetch\(|headers\(|cookies\(/);
 assert.equal(typeof module.SITE_DESCRIPTION,'string');assert.ok(module.SITE_DESCRIPTION.length>20);
 assert.doesNotMatch(module.SITE_DESCRIPTION,/口說|speaking/i);
 assert.doesNotMatch(read('src/modules/Marketing/LandingPage.tsx'),/口說|speaking/i);
 for(const name of ['rootMetadata','homeMetadata','siteJsonLd','serializeJsonLd','canIndexMarketingPath'])assert.equal(typeof module[name],'function',name);
 const source=ts.transpileModule(read('src/modules/Marketing/seo.ts'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022,removeComments:true}}).outputText;
 assert.doesNotMatch(source,/process\.env|headers\(|cookies\(|fetch\(|localStorage|indexedDB|SUPABASE|OPENAI_API_KEY/);
 assert.deepEqual(f.calls,[]);
});
test('root defaults to noindex without leaking homepage canonical or OG url into account/game descendants',()=>{
 const metadata=seo().rootMetadata();assert.equal(absolute(metadata.metadataBase),HOME);
 assert.equal(metadata.robots.index,false);assert.equal(metadata.robots.follow,false);
 assert.equal(metadata.alternates?.canonical??null,null);assert.equal(metadata.openGraph?.url??null,null);
 assert.equal(metadata.robots.googleBot.index,false);assert.equal(metadata.robots.googleBot.follow,false);
});
test('homepage retains its canonical and preview metadata while indexing hold disables general crawlers and Googlebot',()=>{
 const module=seo(),metadata=module.homeMetadata(),rootMeta=module.rootMetadata();
 assert.equal(absolute(metadata.alternates.canonical,rootMeta.metadataBase),HOME);
 assert.equal(metadata.robots.index,false);assert.equal(metadata.robots.follow,false);
 assert.equal(metadata.robots.googleBot.index,false);assert.equal(metadata.robots.googleBot.follow,false);
 assert.equal(absolute(metadata.openGraph.url,rootMeta.metadataBase),HOME);
 assert.equal(metadata.openGraph.type,'website');
 assert.equal(metadata.title.absolute,'雲島冒險記 Skysprig｜零基礎兒童英文遊戲，4–10 歲邊玩邊學');
 assert.equal(metadata.description,'從聽單字、看圖片開始，零基礎也能玩的兒童英文冒險遊戲。探索空島、結識 60 多隻靈寵，學過的英文會在冒險裡反覆出現。無廣告、無課金。');
 assert.equal(metadata.openGraph.title,metadata.title.absolute);assert.equal(metadata.openGraph.description,metadata.description);
});
test('social preview is a single same-origin 1200x630 PNG and a large-image Twitter card',()=>{
 const metadata=seo().homeMetadata(),images=metadata.openGraph.images;
 assert.ok(Array.isArray(images)&&images.length>0);
 const image=images[0];assert.equal(absolute(image.url),SHARE);assert.equal(image.width,1200);assert.equal(image.height,630);assert.equal(image.type,'image/png');assert.ok(image.alt?.length>0);
 assert.equal(metadata.twitter.card,'summary_large_image');
 const twitterImages=Array.isArray(metadata.twitter.images)?metadata.twitter.images:[metadata.twitter.images];
 assert.ok(twitterImages.some(value=>absolute(typeof value==='object'&&!(value instanceof URL)?value.url:value)===SHARE));
 assert.equal(metadata.twitter.creator,undefined);assert.equal(metadata.twitter.site,undefined);
});
test('metadata and structured data stay identical with unrelated synthetic environment credentials or host strings',()=>{
 const clean=fixture().load('src/modules/Marketing/seo.ts'),poisoned=fixture({env:{NODE_ENV:'production',CLOUD_ISLAND_SITE_URL:'https://wrong.example',HTTP_HOST:'wrong.example',OPENAI_API_KEY:'synthetic-never-real',SUPABASE_URL:'https://synthetic.supabase.co',SITE_INDEXING_ENABLED:'true',NEXT_PUBLIC_SITE_INDEXING_ENABLED:'true',ROBOTS_INDEX:'true'}}).load('src/modules/Marketing/seo.ts');
 assert.equal(clean.SITE_INDEXING_ENABLED,false);assert.equal(poisoned.SITE_INDEXING_ENABLED,false);
 for(const name of ['rootMetadata','homeMetadata','siteJsonLd'])assert.deepEqual(normalize(poisoned[name]()),normalize(clean[name]()));
});
test('root layout and homepage actually export their respective metadata factories without duplicate Next definitions',async()=>{
 for(const [file,factory]of [['src/app/layout.tsx','rootMetadata'],['src/app/page.tsx','homeMetadata']]){
  const f=fixture(),route=f.load(file),definitions=['metadata','generateMetadata'].filter(name=>Object.hasOwn(route,name));assert.equal(definitions.length,1,file);
  const actual=definitions[0]==='generateMetadata'?await route.generateMetadata():route.metadata;
  assert.deepEqual(normalize(actual),normalize(seo()[factory]()));assert.deepEqual(f.calls,[]);
 }
});

const privatePaths=['/login','/login/','/signup','/forgot-password','/account','/play','/room','/labs','/labs/mission-scene','/labs/cave-rescue','/labs/cloudhaven-sync','/labs/synthetic.mjs','/parents','/parents/login','/parents/actions','/parents/game-actions','/parents/session','/island','/island/starter.html','/island/rig/siteRuntime.mjs','/api','/api/realtime','/auth','/auth/confirm','/%6cogin','/%6cabs/mission-scene','/parents%2fdevice'];
const publicPaths=['/','/about','/announcements','/privacy','/robots.txt','/sitemap.xml','/share-image','/icon.svg','/assets/cultivation/sky-palace-hero.png','/fonts/game-fonts.css','/jade-ui.css','/login-help','/signup-guide','/forgot-password-help','/accounting','/playground','/roommate','/labs-extra','/parents-guide','/islands','/apiary','/author'];
test('launch indexes exactly four approved marketing pages and keeps login and gameplay noindex',async()=>{
 const indexingFlags={...indexing,SITE_INDEXING_ENABLED:true,PRIVACY_POLICY_APPROVED:true};
 const response=NextResponse.next(),f=fixture({indexingFlags,response});
 const publicRoutes=['/','/about','/announcements','/privacy'];
 const proxy=f.load('src/proxy.ts');
 for(const pathname of [...new Set([...publicPaths,...privatePaths])]){
  response.headers.delete('x-robots-tag');
  const result=await proxy.proxy(new NextRequest(ORIGIN+pathname));
  assert.equal(result.headers.get('x-robots-tag'),publicRoutes.includes(pathname)?null:'noindex, nofollow',pathname);
 }
 const sitemap=normalize(f.load('src/app/sitemap.ts').default());
 assert.deepEqual(sitemap,publicRoutes.map(pathname=>({url:ORIGIN+pathname})));
 assert.equal(f.load('src/app/robots.ts').default().sitemap,ORIGIN+'/sitemap.xml');
 for(const [pathname,file] of publicRoutes.map(pathname=>[pathname,pathname==='/'?'src/app/page.tsx':`src/app${pathname}/page.tsx`])){
  const metadata=f.load(file).metadata;
  assert.equal(metadata.robots.index,true,pathname);
  assert.equal(metadata.alternates.canonical,ORIGIN+pathname);
 }
 const draft=fixture({indexingFlags:{...indexingFlags,PRIVACY_POLICY_APPROVED:false}});
 assert.deepEqual(normalize(draft.load('src/app/sitemap.ts').default()),sitemap.slice(0,-1));
 await assert.rejects(draft.render('src/app/privacy/page.tsx'),/404/);
});
test('approved policy is reachable from the production footer without lifting the indexing hold',async()=>{
 assert.equal(indexing.PRIVACY_POLICY_APPROVED,true);
 assert.equal(indexing.SITE_INDEXING_ENABLED,false);
 const production=fixture();
 const privacy=await production.render('src/app/privacy/page.tsx');
 assert.doesNotMatch(privacy,/草稿，需人工審閱後才能上線|【待確認/);
 assert.match(privacy,/mailto:skysprigtw@gmail.com/);
 assert.match(privacy,/Render 新加坡區/);
 assert.match(privacy,/Supabase 日本東京區/);
 assert.match(privacy,/首次使用口說功能前/);
 assert.match(privacy,/兒童目前只開放聽力，不開放錄音/);
 assert.match(privacy,/每天排程一次/);
 assert.match(privacy,/Cloudflare R2 歐盟區/);
 assert.match(privacy,/每日輪替備份自建立起滿 30 天到期/);
 assert.match(privacy,/由 Resend 寄到家長信箱/);
 assert.match(privacy,/信件內容與投遞紀錄存放在美國/);
 assert.match(privacy,/最近 30 個台灣日曆日/);
 assert.doesNotMatch(privacy,/90 日內隨輪替清除|整個資料庫每天備份/);
 const about=await production.render('src/app/about/page.tsx');
 assert.match(about,/不能用真錢購買/);
 assert.doesNotMatch(about,/待確認/);
 const home=await production.render('src/app/page.tsx');
 for(const href of ['/about','/privacy','/#faq'])assert.ok(home.includes('href="'+href+'"'),href);
});
test('private GET/HEAD browser and crawler responses gain noindex without changing Auth status, redirect or cookies',async()=>{
 for(const pathname of ['/play','/room','/login','/account','/parents/game-actions','/labs/cloudhaven-sync','/island/starter.html','/api/realtime','/auth/confirm','/%6cogin'])for(const method of ['GET','HEAD'])for(const ua of ['Synthetic browser','Googlebot','facebookexternalhit'])for(const status of [200,303,410,503]){
  const headers=new Headers({'Cache-Control':'private, no-store',Vary:'Cookie','Set-Cookie':'synthetic-auth=fixture; Path=/; HttpOnly; Secure; SameSite=Lax'});
  if(status===303)headers.set('Location',HOME+'login?next=%2Fplay');
  const response=new NextResponse(null,{status,headers}),beforeCookie=response.headers.get('set-cookie'),beforeLocation=response.headers.get('location');
  const f=fixture({response}),request=new NextRequest(ORIGIN+pathname,{method,headers:{'User-Agent':ua}}),out=await f.load('src/proxy.ts').proxy(request);
  assert.equal(out,response);assert.equal(out.status,status);assert.equal(out.headers.get('location'),beforeLocation);assert.equal(out.headers.get('set-cookie'),beforeCookie);
  assert.match(out.headers.get('x-robots-tag'),/\bnoindex\b/i);assert.match(out.headers.get('x-robots-tag'),/\bnofollow\b/i);
  assert.equal(out.headers.get('cache-control'),'private, no-store');assert.equal(out.headers.get('vary'),'Cookie');
  assert.equal(f.calls.length,1);assert.equal(f.calls[0][0],'authorize');assert.equal(f.calls[0][1],request);
 }
});
test('indexing hold adds noindex to all normal public/private Proxy responses without changing Auth, cookies or statuses',async()=>{
 const paths=[...new Set([...publicPaths,...privatePaths])];
 for(const env of [{NODE_ENV:'production',CLOUD_ISLAND_NETWORK_PREVIEW:'1'},{NODE_ENV:'development'}])for(const status of [200,303,410,503]){
  const headers=new Headers({'Cache-Control':'synthetic-original-cache',Vary:'Cookie','Set-Cookie':'synthetic-auth=fixture; Path=/; HttpOnly; Secure; SameSite=Lax'});
  if(status===303)headers.set('Location',HOME+'login?next=%2Froom');
  const response=new NextResponse(null,{status,headers}),cookie=response.headers.get('set-cookie'),location=response.headers.get('location');
  const f=fixture({env,response}),module=f.load('src/proxy.ts');let count=0;
  for(const pathname of paths)for(const method of ['GET','HEAD','POST','OPTIONS'])for(const ua of ['Synthetic browser','Googlebot','facebookexternalhit']){
   // Reuse compilation only, never a previous robots result. Every request
   // must independently attach the hold header to the exact Auth response.
   response.headers.delete('x-robots-tag');
   const request=new NextRequest(ORIGIN+pathname,{method,headers:{'User-Agent':ua}}),out=await module.proxy(request);count++;
   assert.equal(out,response);assert.equal(out.status,status);assert.equal(out.headers.get('location'),location);assert.equal(out.headers.get('set-cookie'),cookie);
   assert.equal(out.headers.get('x-robots-tag'),'noindex, nofollow',pathname+' '+method+' '+ua);
   assert.equal(out.headers.get('cache-control'),'synthetic-original-cache');assert.equal(out.headers.get('vary'),'Cookie');
   assert.equal(f.calls.length,count);assert.equal(f.calls.at(-1)[0],'authorize');assert.equal(f.calls.at(-1)[1],request);
  }
  assert.deepEqual(normalize(module.config.matcher),['/((?!_next/static|_next/webpack-hmr).*)'],'Next static/HMR exclusions remain unchanged; indexing policy must not expand Auth to static bundles');
 }
});
test('SEO additions preserve the early malformed-URL and archived-world protections',async()=>{
 for(const [pathname,status]of [['/%',400],['/assets/pokemon/synthetic.png',404],['/_next/image?url=%2Fassets%2Fpokemon%2Fsynthetic.png',404]]){
  const f=fixture({response:NextResponse.next()}),response=await f.load('src/proxy.ts').proxy(new NextRequest(ORIGIN+pathname));assert.equal(response.status,status);assert.deepEqual(f.calls,[]);
 }
});

test('indexing hold permits crawl access to noindex but does not advertise any sitemap',async()=>{
 const f=fixture(),robots=await f.load('src/app/robots.ts').default(),rules=Array.isArray(robots.rules)?robots.rules:[robots.rules];
 const star=rules.find(rule=>rule.userAgent==='*'||Array.isArray(rule.userAgent)&&rule.userAgent.includes('*'));assert.ok(star);
 assert.ok((Array.isArray(star.allow)?star.allow:[star.allow]).includes('/'));
 assert.ok(star.disallow===undefined||star.disallow===''||Array.isArray(star.disallow)&&star.disallow.length===0);
 assert.equal(robots.sitemap,undefined);assert.deepEqual(normalize(robots),{rules:{userAgent:'*',allow:'/'}});assert.deepEqual(f.calls,[]);
});
test('indexing hold publishes an empty sitemap without announcing the homepage or fabricated dates',async()=>{
 const f=fixture(),sitemap=await f.load('src/app/sitemap.ts').default();assert.deepEqual(normalize(sitemap),[]);
 assert.doesNotMatch(JSON.stringify(sitemap),/localhost|127\.0\.0\.1|wrong\.example|\/login|\/parents|\/labs|\/island|\/play|\/room|\/api|\/auth/);assert.deepEqual(f.calls,[]);
});
test('JSON-LD contains the public website, page and FAQ without reviews, offers or account data',()=>{
 const data=seo().siteJsonLd();assert.equal(data['@context'],'https://schema.org');assert.ok(Array.isArray(data['@graph']));
 const nodes=data['@graph'];assert.deepEqual(normalize(nodes.map(node=>node['@type']).sort()),['FAQPage','WebPage','WebSite']);
 assert.equal(nodes.find(node=>node['@type']==='WebSite').name,seo().SITE_NAME);
 for(const node of nodes){assert.equal(absolute(node.url),node['@type']==='FAQPage'?HOME+'#faq':HOME);if(node['@id'])assert.equal(new URL(node['@id']).origin,ORIGIN);}
 const text=JSON.stringify(data);assert.doesNotMatch(text,/aggregateRating|ratingValue|reviewCount|"reviews?"|"offers?"|priceCurrency|priceValidUntil|nicolas|\bGM\b|synthetic|transcript|access_token|email|birthday|dateOfBirth/i);
});
test('JSON-LD serialization survives script terminators and round-trips without executable HTML',()=>{
 const serialize=seo().serializeJsonLd;
 const hostile={name:'</script><script>globalThis.__syntheticXss=1</script>',text:'<img src=x onerror=synthetic> & "quotation"',nested:['\u2028','\u2029','繁體中文']};
 const output=serialize(hostile);assert.equal(typeof output,'string');assert.doesNotMatch(output,/</);assert.deepEqual(JSON.parse(output),hostile);
 assert.deepEqual(JSON.parse(serialize(seo().siteJsonLd())),normalize(seo().siteJsonLd()));
});
test('actual public SSR contains one safe JSON-LD graph and remains independent of Auth and saved progress',async()=>{
 const f=fixture(),html=await f.render('src/app/page.tsx',{searchParams:Promise.resolve({name:'Synthetic Private Name',next:'https://wrong.example'})});
 const scripts=[...html.matchAll(/<script\b(?=[^>]*type="application\/ld\+json")[^>]*>([\s\S]*?)<\/script>/g)];assert.equal(scripts.length,1);assert.deepEqual(JSON.parse(scripts[0][1]),normalize(seo().siteJsonLd()));
 const faq=JSON.parse(scripts[0][1])['@graph'].find(node=>node['@type']==='FAQPage');
 const displayed=[...html.matchAll(/<details class="faqItem"><summary>([^<]+)<\/summary><p>([^<]+)<\/p><\/details>/g)].map(([,question,answer])=>({question,answer}));
 assert.equal(displayed.length,10);
 assert.equal(displayed.find(row=>row.question==='可用什麼裝置？')?.answer,'建議使用電腦或平板；手機可試玩，部分畫面可能較擠。');
 assert.deepEqual(faq.mainEntity.map(row=>({question:row.name,answer:row.acceptedAnswer.text})),displayed);
 assert.doesNotMatch(html,/Synthetic Private Name|wrong\.example|nicolas|\bGM\b/);assert.deepEqual(f.calls,[]);
});
test('document language is Traditional Chinese while game entrance wrappers explicitly retain English',async()=>{
 const f=fixture(),html=await f.render('src/app/layout.tsx',{children:React.createElement('main',{},'Synthetic public content')});assert.match(html,/<html\b[^>]*lang="zh-Hant"/);assert.deepEqual(f.calls,[]);
 for(const file of ['src/app/play/page.tsx','src/app/room/page.tsx']){const game=fixture({allowGame:true}),markup=await game.render(file);assert.match(markup,/lang="en"/);assert.deepEqual(game.calls,[]);}
});
test('share-image GET composes local assets at 1200x630 without network/Auth/private file reads',async()=>{
 const f=fixture(),route=f.load('src/app/share-image/route.ts');assert.equal(route.runtime,'nodejs');assert.equal(typeof route.GET,'function');
 const response=await route.GET(new NextRequest(SHARE));assert.equal(response.status,200);assert.match(response.headers.get('content-type'),/^image\/png(?:;|$)/i);
 const image=f.calls.find(call=>call[0]==='image');assert.ok(image,'route must create an ImageResponse');assert.equal(image[2].width,1200);assert.equal(image[2].height,630);
 assert.ok(f.calls.some(call=>call[0]==='asset'),'share art must come from local public files');assert.ok(f.calls.every(call=>['asset','image'].includes(call[0])));
});
test('celestial sprout icon shares one design across favicon, header, Apple icon and share art without external resources',()=>{
 const icon=read('src/app/icon.svg');assert.match(icon,/<svg\b/);assert.match(icon,/viewBox=/);assert.doesNotMatch(icon,/<script|<foreignObject|<image|\son\w+=|(?:href|src)=["']https?:\/\//i);
 assert.equal(icon,read('public/assets/brand/skysprig-mark.svg'),'favicon must match the shared brand master');
 for(const file of ['src/modules/Marketing/MarketingNavigation.tsx','src/app/apple-icon.tsx','src/app/share-image/route.ts'])assert.match(read(file),/assets\/brand\/skysprig-mark\.svg/);
 assert.ok(!/\p{Extended_Pictographic}/u.test(icon));
});
test('Next global headers share the source flag and cover static resources without expanding Proxy/Auth',async()=>{
 // A separate test below checks the intentionally restricted oral starter.
 const expected=[{source:'/:path*',headers:[{key:'X-Robots-Tag',value:'noindex, nofollow'}]}];
 const actual=await import(pathToFileURL(path.join(root,'next.config.mjs')).href);assert.equal(typeof actual.createNextConfig,'function');
 const {islandEntryImages}=await import('./island-entry-images.mjs');
 const assetHeaders=Object.keys(islandEntryImages).map(source=>({source,headers:[{key:'Vary',value:'Accept'}]}));
 assert.deepEqual(normalize(await actual.createNextConfig().headers()),[...assetHeaders,...expected]);
 const source=read('next.config.mjs'),ast=ts.createSourceFile('next.config.mjs',source,ts.ScriptTarget.Latest,true,ts.ScriptKind.JS);
 assert.ok(ast.statements.some(statement=>ts.isImportDeclaration(statement)&&statement.moduleSpecifier.text.endsWith('/src/modules/Marketing/site-indexing.mjs')),'Next config must import the same shared flag');
 assert.ok(!ast.statements.filter(ts.isVariableStatement).some(statement=>statement.declarationList.declarations.some(declaration=>ts.isIdentifier(declaration.name)&&declaration.name.text==='SITE_INDEXING_ENABLED')),'Next config cannot duplicate the source flag');
 const compiled=ts.transpileModule(source,{fileName:'next-config-synthetic.ts',compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2022}}).outputText;
 for(const enabled of [false,true]){
  const module={exports:{}},namespace=enabled?Object.freeze({...indexing,SITE_INDEXING_ENABLED:true}):indexing;
  vm.runInNewContext(compiled,{module,exports:module.exports,require:name=>{if(name.endsWith('/island-entry-images.mjs'))return {islandEntryImages};assert.ok(name.endsWith('/site-indexing.mjs'));return namespace;},process:{env:{SITE_INDEXING_ENABLED:'true',NEXT_PUBLIC_SITE_INDEXING_ENABLED:'true',ROBOTS_INDEX:'true'}},URL},{filename:'next-config-synthetic.ts'});
  assert.deepEqual(normalize(await module.exports.createNextConfig().headers()),enabled?assetHeaders:[...assetHeaders,...expected],'only a deliberate source flag change may alter global noindex headers');
 }
 const proxy=fixture({response:NextResponse.next()}).load('src/proxy.ts');assert.deepEqual(normalize(proxy.config.matcher),['/((?!_next/static|_next/webpack-hmr).*)']);
});
test('direct legacy oral starter denies missing speaking entitlement without changing ordinary exploration or Auth redirects',async()=>{
 const f=fixture({speaking:false,response:NextResponse.next()}),module=f.load('src/proxy.ts');
 const denied=await module.proxy(new NextRequest(ORIGIN+'/island/starter.html?slot=1'));assert.equal(denied.status,404);assert.match(denied.headers.get('x-robots-tag'),/noindex/);
 const normal=fixture({speaking:false,response:NextResponse.next()});assert.equal((await normal.load('src/proxy.ts').proxy(new NextRequest(ORIGIN+'/island/index.html'))).status,200);
 const redirect=NextResponse.redirect(ORIGIN+'/login');const signedOut=fixture({speaking:false,response:redirect});assert.equal(await signedOut.load('src/proxy.ts').proxy(new NextRequest(ORIGIN+'/island/starter.html')),redirect);
});
