import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

async function swipeLeft(page) {
  const session = await page.context().newCDPSession(page)
  const look = page.locator('article[data-active="true"]')
  await look.scrollIntoViewIfNeeded()
  const box = await look.boundingBox()
  const y = Math.min(box.y + box.height / 2, page.viewportSize().height - 40)
  for (let i = 0; i <= 10; i++) {
    const x = box.x + box.width * (0.8 - 0.06 * i)
    await session.send('Input.dispatchTouchEvent', {
      type: i === 0 ? 'touchStart' : 'touchMove',
      touchPoints: [{ x, y }],
    })
    await page.waitForTimeout(24)
  }
  await session.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] })
  await session.detach()
}

async function check(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: width === 390, reducedMotion: 'reduce' })
  page.setDefaultTimeout(5000)
  const errors = []
  page.on('pageerror', error => errors.push(error.message))
  page.on('console', message => {
    if (message.type() === 'error') errors.push(message.location().url+" "+message.text())
  })

  const button = name => page.getByRole('button', { name, exact: true })
  async function checkView(name) {
    await page.evaluate(() => document.fonts.ready)
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    assert.ok(overflow <= 1, `${name} overflows by ${overflow}px at ${width}px`)
    await page.screenshot({ path: `test-results/${name}-${width}.png`, fullPage: true })
  }
  async function active(index) {
    await page.locator(`article[data-look="${index}"][data-active="true"]`).waitFor()
    assert.equal(await page.locator('article[data-active="true"]').count(), 1)
  }

  await page.goto(process.env.BASE_URL || 'http://localhost:5173')
  await active(0)
  assert.equal(await page.locator('article[data-look]').count(), 3)
  await checkView('Today')
  await button('Next look').click()
  await active(1)
  await page.keyboard.press('ArrowRight')
  await active(2)
  await page.keyboard.press('ArrowLeft')
  await active(1)
  await button('Previous look').click()
  await active(0)
  if (width === 390) {
    await swipeLeft(page)
    await active(1)
  }
  await button('Wardrobe').click()
  const garments = page.locator('button[data-item]')
  await garments.first().waitFor()
  assert.equal(await garments.count(), 9)
  await checkView('Wardrobe')
  assert.ok(await garments.locator('img').evaluateAll(images => images.every(img => img.naturalWidth > 0)))
  await button('Tops').click()
  assert.equal(await garments.count(), 2)
  await page.getByRole('searchbox').fill('blue')
  assert.equal(await garments.count(), 1)
  await garments.first().click()
  await button('View Open collar →').click()
  await active(1)
  await button('Save Open collar').click()
  await button('Saved').click()
  assert.equal(await page.locator('article').count(), 1)
  await button('Wear this').click()
  await button('Undo choice').click()
  await button('Unsave Open collar').click()
  assert.equal(await page.locator('article').count(), 0)
  await button('Wardrobe').click()
  await button('All').click()
  await page.getByRole('searchbox').fill('')
  const photo = await page.locator('[data-item="tee"] img').screenshot()
  const chooser = page.waitForEvent('filechooser')
  await button('Add photos').click()
  await (await chooser).setFiles([photo, Buffer.from('broken'),photo,photo].map((buffer,i)=>({
    name: 'piece'+i+'.png', mimeType: 'image/png', buffer
  })))
  await page.getByText(/Saved 3 of 4.*could not open/).waitFor()
  const personal = page.locator('[data-personal]')
  assert.equal(await personal.count(),3)
  await page.reload()
  await personal.first().click()
  await page.getByLabel('Name',{exact:true}).fill('My tee')
  await page.getByLabel('Category').selectOption('Tops')
  await page.getByLabel('Color',{exact:true}).fill('Pearl')
  await button('Save changes').click()
  await page.getByText('Changes saved in this browser.').waitFor()
  await page.reload()
  await page.getByRole('searchbox').fill('pearl')
  const edited = page.getByRole('button',{name:/My tee.*Tops.*Pearl/})
  await edited.waitFor()
  await edited.locator('img').evaluate(img=>img.decode())
  assert.equal(await personal.count(),1)
  await checkView('Personal')
  if(width===1440 && process.env.CUTOUT){
    await button('Create cutouts (1)').click()
    await page.getByText(/Cutouts ready|failed\.|Processing interrupted/).waitFor({timeout:90000})
    await page.getByText(/Cutouts ready/).waitFor()
    await page.reload()
    await edited.click()
    await button('Show original').click()
    await button('Show cutout').click()
    await button('Close').click()
  }
  await page.getByRole('searchbox').fill('')
  await personal.filter({hasText:'Untitled piece'}).first().click()
  await page.getByLabel('Name',{exact:true}).fill('Wide trousers')
  await page.getByLabel('Category').selectOption('Bottoms')
  await button('Save changes').click()
  await page.getByText('Changes saved in this browser.').waitFor()
  await button('Today').click()
  await button('Save My tee').click()
  await button('Wear this').click()
  await page.reload()
  await button('Undo choice').waitFor()
  await button('Saved').click()
  await button('Unsave My tee').waitFor()
  assert.equal(await page.locator('article').count(),1)
  await button('Wardrobe').click()
  await edited.click()
  await button('Delete').click()
  await button('Confirm delete').click()
  await page.getByText('Piece deleted.').waitFor()
  await page.reload()
  await personal.first().waitFor()
  assert.equal(await personal.count(),2)
  assert.equal(await edited.count(),0)
  assert.deepEqual(errors, [])
  await page.close()
  console.log(`Passed Today and Wardrobe at ${width}px`)
}

const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const [width, height] of [[390, 844], [768, 1024], [1440, 960]]) {
    await check(browser, width, height)
  }
} finally {
  await browser.close()
}
