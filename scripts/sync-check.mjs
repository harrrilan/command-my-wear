import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
  let snapshot=null
  let photo
  for(const width of [1280,390]){
    const page=await browser.newPage({viewport:{width,height:880}})
    page.setDefaultTimeout(6000)
    await page.goto((process.env.BASE_URL||'http://127.0.0.1:5173')+'/#sync')
    const button=name=>page.getByRole('button',{name,exact:true})
    async function shot(name){
      assert.ok(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
      await page.screenshot({path:'test-results/'+name+'-'+width+'.png',fullPage:true})
    }
    await button('Send sign-in email').waitFor()
    assert.equal(await page.locator('input[type=password]').count(),0)
    await shot('Passwordless')
    const uid='00000000-1111-4333-8000-000000000001'
    const user={id:uid,email:'demo@example.invalid',role:'authenticated'}
    const token=['e30',Buffer.from(JSON.stringify({sub:uid,exp:Math.floor(Date.now()/1000)+3600})).toString('base64url'),'sample'].join('.')
    await page.route('https://*.supabase.co/**',async route=>{
      const path=new URL(route.request().url()).pathname
      if(path.endsWith('/otp')){
        const body=route.request().postDataJSON()
        assert.equal(body.email,user.email)
        assert.ok(body.code_challenge && !('password' in body))
        return route.fulfill({json:{}})
      }
      if(path.endsWith('/token')||path.endsWith('/verify')){
        const body=route.request().postDataJSON()
        if(path.endsWith('/verify')){
          assert.equal(body.type,'email')
          assert.equal(body.email,user.email)
          if(body.token!=='01234567')return route.fulfill({status:403,json:{message:'Expired'}})
        }else{
          assert.equal(body.auth_code,'mock-code')
          assert.ok(body.code_verifier)
        }
        return route.fulfill({json:{access_token:token,expires_in:3600,refresh_token:'fixture',token_type:'bearer',user}})
      }
      if(path.endsWith('/can_sync_wardrobe'))return route.fulfill({json:true})
      if(path.endsWith('/wardrobe_snapshots')){
        if(route.request().method()==='GET')return route.fulfill({json:snapshot?[snapshot]:[]})
        snapshot={...route.request().postDataJSON(),updated_at:'2026-12-22T14:00:00Z'}
        return route.fulfill({json:{revision:snapshot.revision}})
      }
      if(path.includes('/storage/v1/object/')){
        if(route.request().method()==='GET')return route.fulfill({body:photo,contentType:'image/png'})
        assert.ok(route.request().postDataBuffer().includes(photo))
        return route.fulfill({json:{Key:path}})
      }
      return route.fulfill({json:user})
    })
    await page.getByLabel('Email').fill(user.email)
    await button('Send sign-in email').click()
    await button('Verify code').waitFor()
    assert.ok(await page.getByRole('button',{name:/Resend in/}).isDisabled())
    assert.equal(await page.getByLabel('One-time code').inputValue(),'')
    await shot('CheckEmail')
    if(width===1280){
      await page.goto(new URL('/?code=mock-code',page.url()).href)
      await button('Sign out').waitFor()
      assert.ok(page.url().endsWith('/#sync'))
    }else{
      await page.getByLabel('One-time code').fill('123456')
      await button('Verify code').click()
      await page.getByText(/Invalid or expired/).waitFor()
      await page.getByLabel('One-time code').fill('01234567')
      await button('Verify code').click()
    }
    if(width===1280){
      await button('Wardrobe').click()
      photo=await page.locator('[data-item="tee"] img').screenshot()
      await page.locator('input[type=file]').setInputFiles({name:'demo.png',mimeType:'image/png',buffer:photo})
      await page.getByText(/Saved 1 of 1/).waitFor()
      await button('Sync').click()
      await button('Upload this wardrobe').click()
      assert.equal(snapshot,null)
      await button('Confirm upload').click()
      await page.getByText('Your wardrobe is saved privately.').waitFor()
      assert.equal(snapshot.payload.items.length,1)
    }
    await button('Download cloud copy').waitFor()
    await shot('Cloud')
    await button('Download cloud copy').click()
    await shot('Confirm')
    await Promise.all([page.waitForEvent('load'),button('Confirm download').click()])
    await button('Wardrobe').click()
    await page.locator('[data-personal] img').evaluate(img=>img.decode())
    await button('Sync').click()
    await button('Sign out').click()
    await button('Send sign-in email').waitFor()
    await page.close()
  }
}finally{await browser.close()}
