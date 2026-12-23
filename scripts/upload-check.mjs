// Production build only. Use isolated browser data and the bundled sample.
import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
import {modelUrl} from '../src/model.ts'
const browser=await chromium.launch({channel:'chrome'})
try{
  const page=await browser.newPage({viewport:{width:390,height:844}})
  const button=name=>page.getByRole('button',{name,exact:true})
  const target=process.env.BASE_URL||'http://127.0.0.1:4173'
  let calls=0,cloud=0
  await page.route('https://*.supabase.co/**',route=>{cloud++;return route.abort()})
  await page.route(modelUrl,route=>{
    calls++
    assert.equal(route.request().method(),'GET')
    assert.equal(route.request().postData(),null)
    if(calls===1)return route.fulfill({body:'invalid model'})
    if(calls>2)return route.abort()
    return route.continue()
  })
  await page.goto(target+'/#wardrobe')
  const sample=await page.locator('[data-item="tee"] img').screenshot()
  const add=()=>page.locator('input[accept="image/*"]').setInputFiles({name:'tee.png',mimeType:'image/png',buffer:sample})
  await add()
  await page.getByText(/Processing interrupted/).waitFor({timeout:20000})
  await page.reload()
  const retry=button('Create cutouts (1)')
  await retry.waitFor()
  await page.screenshot({path:'test-results/UploadRetry-390.png'})
  await retry.click()
  await page.getByText(/Cutouts ready/).waitFor({timeout:150000})
  const ready=page.locator('[data-personal] img[data-lighting="Catalog"]')
  await page.locator('[data-personal]').first().scrollIntoViewIfNeeded()
  await ready.first().evaluate(img=>img.decode())
  await page.evaluate(()=>window.scrollTo(0,0))
  await page.screenshot({path:'test-results/UploadReady-390.png'})
  await page.reload()
  await page.locator('[data-personal]').waitFor()
  await add()
  await page.getByText(/Cutouts ready/).waitFor({timeout:120000})
  assert.equal(calls,2,'Second import uses cached model')
  assert.equal(await page.locator('[data-personal]').count(),2)
  await button('Upload to cloud').click()
  await button('Send sign-in email').waitFor()
  assert.equal(cloud,0,'No Supabase calls before sign-in')
  console.log('Integrity rejection, manual retry, cache, automatic import and signed-out upload passed')
}finally{await browser.close()}
