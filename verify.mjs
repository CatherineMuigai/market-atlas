// Run "node verify.mjs" without dependencies. Add --browser for optional UI checks.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import vm from 'node:vm';

const read = name => readFileSync(new URL(name,import.meta.url),'utf8').replaceAll('\r\n','\n');
const html = read('index.html');
const data = JSON.parse(html.match(/<script id="prices"[^>]*>([\s\S]*?)<\/script>/)[1]);
const source = read('wholesale.csv').trim()+'\n';
assert.equal(createHash('sha256').update(source).digest('hex'),
    '4717bc23ff31105150a00ebcefc355f858b8094d779fdff5f7b077806dd411a8');
const records = source.trim().split('\n').slice(1);
assert.equal(records.length,81);
assert.equal(Object.keys(data.markets).length,8);
const actual = records.map(line=>{
    // Quotes enclose the only embedded comma in this fixed schema.
    const fields=line.match(/"[^"]*"|[^,]+/g);
    assert.equal(fields.length,10);
    const [month,name,id,type,crop,commodity,date,unit,price,perkg] = fields;
    assert.equal(type,'Wholesale');
    assert.equal(data.markets[id],name);
    assert.equal(date,month+'-15');
    const bagspec = {Maize:['"Maize (white, dry)"',90],Potatoes:['"Potatoes (Irish, white)"',50]};
    assert.equal(commodity,bagspec[crop][0]);
    assert.equal(unit,bagspec[crop][1]+' KG');
    assert.ok(Math.abs(Number(perkg)*bagspec[crop][1]-Number(price))<1e-7);
    assert.match(price,/^\d+(\.\d{1,2})?$/);
    return [month,id,crop,Math.round(Number(price)*100)];
});
assert.deepEqual(actual,data.rows);

// This is the very model loaded by the offline page. Inputs are integer cents.
const src=html.match(/<script id="model">([\s\S]*?)<\/script>/)[1];
const atlas=vm.runInNewContext(src+'\natlas');
const {compare,months}=atlas(data);
assert.equal(months.length,26);
const reference={a:'5671',b:'4626',fa:25000,fb:75000,bags:1,crop:'Maize'};
const run = options=>compare({...reference,...options});
const matched = run().filter(r=>r.saving!==null);
assert.deepEqual(Array.from(matched,r=>r.saving),[-55040,-4370,5035,30010,10030]);
assert.equal(matched.at(-1).limit,85030);
assert.equal(run({fb:85030}).at(-1).saving,0);
assert.equal(run({fb:85031}).at(-1).saving,-1);
assert.equal(run({bags:2}).at(-1).saving,70060);
assert.equal(run({crop:'Potatoes'}).at(-1).saving,null);
assert.throws(()=>atlas({...data,rows:[...data.rows,data.rows[0]]}),/repeated/);
for(const bad of [{a:'4626'},{fa:-1},{fb:NaN},{fb:0.1},{bags:0},{bags:11},{bags:1.5}])
    assert.throws(()=>run(bad));
let cases=0;
for(const crop of ['Maize','Potatoes']) for(const a of Object.keys(data.markets))
    for(const b of Object.keys(data.markets)) if(a!==b){
        const forward=run({a,b,crop}),reverse=run({a:b,b:a,fa:75000,fb:25000,crop});
        for(const [i,r] of forward.entries()){
            if(r.ta===null || r.tb===null) assert.equal(r.saving,null);
            else {
                assert.equal(r.saving+reverse[i].saving,0);
                assert.equal(r.limit-75000,r.saving);
                assert.equal(r.ta-r.tb,r.saving);
            }
            cases++;
        }
    }
console.log('Verified 81 observations and '+cases+' market-pair, crop and month combinations.');

if(process.argv.includes('--browser')){
    const {chromium}=createRequire(import.meta.url)('playwright');
    const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,headless:true});
    try {
        for(const width of [320,390,768,920,1366]){
            const page=await browser.newPage({viewport:{width,height:900},offline:true});
            const errors=[];
            page.on('pageerror',e=>errors.push(e.message));
            page.setDefaultTimeout(2500);
            await page.goto(new URL('index.html',import.meta.url).href);
            assert.equal(await page.textContent('#verdict'),'B saves KSh 100.30');
            assert.equal(await page.locator('.month').count(),5);
            assert.equal(await page.locator('.slot').count(),26);
            assert.equal(await page.locator('.slot[data-code=AB]').count(),5);
            await page.click('.slot[data-month="2024-11"]');
            assert.equal(await page.textContent('#verdict'),'No comparison for Nov 2024');
            await page.click('#reset');
            const fits=async()=>assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth),'Overflow at '+width);
            await fits();
            await page.fill('#fb','850.30');
            assert.equal(await page.textContent('#verdict'),'Both totals are equal');
            await page.fill('#fb','');
            assert.equal(await page.locator('.month').count(),0);
            await page.click('#reset');
            await page.click('.month:first-child');
            assert.equal(await page.textContent('#verdict'),'A saves KSh 550.40');
            await page.selectOption('#crop','Potatoes');
            assert.match(await page.textContent('#verdict'),/No comparison/);
            await page.click('#pair');
            assert.equal(await page.inputValue('#date'),'2025-05');
            await page.click('.tile[data-market="185"]');
            assert.equal(await page.inputValue('#b'),'185');
            await page.selectOption('#bags','10');
            await page.click('.history summary');
            await fits();
            await page.selectOption('#date','2024-11');
            assert.equal(await page.locator('.tile:enabled').count(),0);
            assert.deepEqual(errors,[]);
            await page.close();
            console.log('Offline interaction and width checks passed at '+width+'px.');
        }
    }finally{await browser.close();}
}
