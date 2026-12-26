const {chromium}=require('playwright');
const {pathToFileURL}=require('node:url');
const path=require('node:path');
const assert=require('node:assert/strict');
const fs=require('node:fs');
(async()=>{
 const options={headless:true,args:['--enable-unsafe-swiftshader','--disable-background-networking']};
 const exe=process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
 if(fs.existsSync(exe)) options.executablePath=exe;
 const browser=await chromium.launch(options);
 try{
 const errors=[];
 const page=await browser.newPage({viewport:{width:1440,height:900},offline:true,locale:'ru-RU'});
 page.setDefaultTimeout(4500);
 page.on('pageerror',e=>{errors.push(e.message);console.error(e.message)});
 page.on('dialog',d=>{console.log('dialog',d.message());d.accept()});
 const guide=pathToFileURL(path.resolve(process.argv.slice(2).find(a=>a!=='--export')||'guide.html')).href;
 await page.emulateMedia({media:'print'});
 await page.goto(guide);
 const gaps=await page.locator("article").evaluateAll(articles=>articles.map(article=>{
   const footer=article.querySelector('footer');
   return Math.round(footer.getBoundingClientRect().top-footer.previousElementSibling.getBoundingClientRect().bottom);
 }));
 console.log("Отступы от колонтитулов, px",gaps);
 assert(gaps.every(g=>g>8),'Не хватает места перед нижним колонтитулом');
 const pdf=await page.pdf({printBackground:true,preferCSSPageSize:true,tagged:true,outline:true});
 if(process.argv.includes('--export')) fs.writeFileSync('Kontur_Guide.pdf',pdf);
 await page.emulateMedia({media:'screen'});
 await page.reload();
 const fits=async()=>assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth),false);
 for(const width of [1440,768,375,320]){
   await page.setViewportSize({width,height:820});
   await fits();
   assert.equal(await page.locator("figure img").evaluateAll(images=>images.every(img=>img.complete&&img.naturalWidth>700)),true);
   for(const anchor of ['start','map','log','settings','compare']){
     await page.locator('nav a[href="#'+anchor+'"]').click();
     const current=page.locator('article#'+anchor);
     assert.equal(await current.isVisible(),true);
     const heading=await current.locator('h1,h2').boundingBox();
     assert(heading.y>90 && heading.y<350,'Заголовок '+anchor+' вне экрана '+heading.y);
   }
   await page.locator('#compare .zoom').click();
   await page.locator('dialog[open] img').waitFor();
   await page.locator('dialog button').click();
   await fits();
 }
 const next=page.waitForEvent('popup');
 await page.locator('.launch').click();
 const demo=await next;
 await demo.waitForSelector('#go');
 assert.match(await demo.locator('#mode').innerText(),/Контрольный показ/);
 await demo.close();
 assert.deepEqual(errors,[]);
 console.log('Готово. Проверены разделы, увеличение снимков, запуск и мобильная вёрстка.');
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
