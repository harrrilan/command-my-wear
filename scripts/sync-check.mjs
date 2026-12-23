import {chromium} from 'playwright-core'
import assert from 'node:assert/strict'
const browser=await chromium.launch({channel:'chrome'})
try{
  let snapshot=null
  let photo
  let cutout
  const objects=new Map()
  for(const width of [1280,390]){
    const page=await browser.newPage({viewport:{width,height:880}})
    page.setDefaultTimeout(6000)
    await page.goto((process.env.BASE_URL||'http://127.0.0.1:5173')+'/#sync')
    const button=name=>page.getByRole('button',{name,exact:true})
    const catalog=page.locator('[data-personal] img[data-lighting=Catalog]')
    async function imageBytes(locator){
      return Buffer.from(await locator.evaluate(async img=>{
        await img.decode()
        return Array.from(new Uint8Array(await (await fetch(img.src)).arrayBuffer()))
      }))
    }
    async function inspectPiece(){
      await page.locator('[data-personal] img').scrollIntoViewIfNeeded()
      await catalog.waitFor({timeout:20000})
      await catalog.evaluate(img=>img.decode())
      await catalog.click()
      const editor=page.getByRole('dialog',{name:'Edit piece'})
      await button('Edit photo').click()
      assert.equal(await button('Catalog').getAttribute('aria-pressed'),'true')
      await button('Off').click()
      const raw=await imageBytes(editor.locator('img[data-lighting=Off]'))
      await button('Show original').click()
      await button('Show cutout').waitFor()
      assert.ok(photo.equals(await imageBytes(editor.locator('img'))),'Original bytes are unchanged')
      await button('Close').click()
      return raw
    }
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
        assert.equal(route.request().method(),snapshot?'PATCH':'POST')
        if(snapshot)assert.equal(new URL(route.request().url()).searchParams.get('revision'),'eq.'+snapshot.revision)
        assert.equal(route.request().postDataJSON().revision,(snapshot?.revision||0)+1)
        snapshot={...route.request().postDataJSON(),updated_at:'2026-12-22T14:00:00Z'}
        return route.fulfill({json:{revision:snapshot.revision}})
      }
      if(path.endsWith('/storage/v1/object/wardrobe-private')&&route.request().method()==='DELETE'){
        const keys=route.request().postDataJSON().prefixes
        for(const key of keys){
          assert.ok(key.startsWith(uid+'/'))
          assert.ok(!snapshot.payload.items.some(item=>item.photo===key||item.cutout===key))
          objects.delete(key)
        }
        return route.fulfill({json:[]})
      }
      if(path.includes('/storage/v1/object/')){
        const key=path.split('/wardrobe-private/')[1]
        assert.ok(key?.startsWith(uid+'/'))
        if(route.request().method()==='GET'){
          assert.ok(objects.has(key))
          return route.fulfill({body:objects.get(key),contentType:'image/png'})
        }
        const type=route.request().headers()['content-type']
        const body=route.request().postDataBuffer()
        const form=await new Response(body,{headers:{'content-type':type}}).formData()
        const file=[...form.values()].find(value=>typeof value!=='string')
        assert.equal(file.type,'image/png')
        assert.ok(!objects.has(key))
        objects.set(key,Buffer.from(await file.arrayBuffer()))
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
      assert.ok(['#sync','#settings'].includes(new URL(page.url()).hash))
    }else{
      await page.getByLabel('One-time code').fill('123456')
      await button('Verify code').click()
      await page.getByText(/Invalid or expired/).waitFor()
      await page.getByLabel('One-time code').fill('01234567')
      await button('Verify code').click()
    }
    if(width===1280){
      assert.ok(await page.getByRole('checkbox',{name:/Catalog processing/}).isChecked())
      await button('Wardrobe').click()
      photo=await page.locator('[data-item="tee"] img').screenshot()
      await page.getByRole('button',{name:/Add pieces/}).click()
      const chooser=page.waitForEvent('filechooser')
      await button('Add multiple photos').click()
      const picker=await chooser
      assert.ok(picker.isMultiple())
      await picker.setFiles({name:'demo.png',mimeType:'image/png',buffer:photo})
      await page.getByRole('button',{name:/Review pieces/}).waitFor({timeout:150000})
      cutout=await inspectPiece()
      assert.equal(cutout.toString('ascii',1,4),'PNG')
      assert.ok(!photo.equals(cutout))
      await shot('CatalogUpload')
      await button('Settings').click()
      await button('Upload this wardrobe').click()
      assert.equal(snapshot,null)
      assert.equal(objects.size,0)
      await button('Confirm upload').click()
      await page.getByText('Your wardrobe is saved privately.').waitFor()
      assert.equal(snapshot.payload.items.length,1)
      const item=snapshot.payload.items[0]
      assert.equal(item.lighting,'Catalog')
      assert.notEqual(item.photo,item.cutout)
      assert.equal(objects.size,2)
      assert.ok(photo.equals(objects.get(item.photo)))
      assert.ok(cutout.equals(objects.get(item.cutout)))
    }
    await button('Download cloud copy').waitFor()
    await shot('Cloud')
    await button('Download cloud copy').click()
    await shot('Confirm')
    await Promise.all([page.waitForEvent('load'),button('Confirm download').click()])
    await button('Wardrobe').click()
    assert.ok(cutout.equals(await inspectPiece()),'Cutout bytes survive cloud round trip')
    await shot('CatalogDownloaded')
    await button('Settings').click()
    const automatic=page.getByRole('checkbox',{name:/Automatic sync/})
    assert.equal(await automatic.isChecked(),false,'Automatic sync requires opt-in on each device')
    if(width===390){
      const name=page.getByRole('dialog',{name:'Edit piece'}).getByLabel('Name',{exact:true})
      const rename=async value=>{
        await button('Wardrobe').click()
        await page.locator('[data-personal]').click()
        await name.fill(value)
        await button('Save changes').click()
        await name.waitFor({state:'hidden'})
      }
      await automatic.check()
      const originalKeys=[...objects.keys()]
      const saved=page.waitForResponse(r=>r.url().includes('/wardrobe_snapshots')&&r.request().method()==='PATCH',{timeout:15000})
      await rename('Updated tee')
      await saved
      assert.equal(snapshot.payload.items[0].name,'Updated tee')
      await button('Settings').click()
      await page.getByText(/Version 2\b/).waitFor()
      assert.deepEqual([...objects.keys()],originalKeys,'Renaming reuses both photo files')
      // A newer revision may replace an unchanged copy.
      snapshot.revision++
      snapshot.payload.items[0].name='Synced tee'
      const reloaded=page.waitForEvent('load',{timeout:15000})
      await page.evaluate(()=>window.dispatchEvent(new Event('online')))
      await reloaded
      await button('Wardrobe').click()
      await page.locator('[data-personal]').getByText('Synced tee').waitFor()
      await button('Settings').click()
      await automatic.waitFor()
      assert.ok(await automatic.isChecked())
      await rename('Local tee')
      // Another device changes the same piece before the local debounce ends.
      snapshot.revision++
      snapshot.payload.items[0].name='Remote tee'
      await button('Settings').click()
      await page.getByText(/Both copies have changes/).waitFor({timeout:15000})
      assert.equal(await automatic.isChecked(),false)
      assert.equal(snapshot.payload.items[0].name,'Remote tee')
      await shot('SyncConflict')
      await button('Wardrobe').click()
      await page.locator('[data-personal]').click()
      assert.equal(await name.inputValue(),'Local tee')
      await button('Close').click()
      await button('Settings').click()
    }
    if(width===1280){
      await automatic.check()
      await button('Wardrobe').click()
      await page.locator('[data-personal]').click()
      await button('Delete').click()
      await button('Confirm delete').click()
      await button('Settings').click()
      await page.getByText(/Confirm an upload to remove/).waitFor()
      assert.equal(await automatic.isChecked(),false)
      assert.equal(snapshot.payload.items.length,1)
    }
    await button('Sign out').click()
    await button('Send sign-in email').waitFor()
    await page.close()
  }
}finally{await browser.close()}
