import assert from 'node:assert/strict'
import { chromium } from 'playwright-core'

// Each page uses an isolated profile. Only the bundled sample illustrations enter this closet.
async function seedCloset(page) {
  await page.evaluate(async () => {
    const pieces = await Promise.all([
      ['tee', 'Pocket tee', 'Tops', 'Ivory'],
      ['shirt', 'Stripe shirt', 'Tops', 'Light blue'],
      ['tee2', 'Cotton tee', 'Tops', 'Cream'],
      ['olive', 'Relaxed chinos', 'Bottoms', 'Dark olive'],
      ['denim', 'Straight jeans', 'Bottoms', 'Dark blue'],
      ['loafers', 'Penny loafers', 'Shoes', 'Brown'],
      ['sneakers', 'Canvas sneakers', 'Shoes', 'White'],
      ['jacket', 'Work jacket', 'Outerwear', 'Navy']
    ].map(async ([id, name, category, color], created) => {
      const file = id === 'tee2' ? 'tee' : id
      const response = await fetch('/garments/' + file + '.svg')
      if (!response.ok) throw Error('Missing sample ' + file)
      return { id, name, category, color, created, photo: await response.blob() }
    }))
    await new Promise((resolve, reject) => {
      const open = indexedDB.open('command-my-wear')
      open.onerror = () => reject(open.error)
      open.onsuccess = () => {
        const tx = open.result.transaction('garments', 'readwrite')
        const store = tx.objectStore('garments')
        pieces.forEach(piece => store.add(piece))
        tx.oncomplete = () => { open.result.close(); resolve() }
        tx.onabort = () => reject(tx.error)
      }
    })
  })
}

async function check(browser, width, height) {
  const page = await browser.newPage({ viewport: { width, height }, hasTouch: width === 390, reducedMotion: 'reduce' })
  const errors = []
  page.setDefaultTimeout(6000)
  page.on('pageerror', error => errors.push(error.message))
  await page.route('https://*.open-meteo.com/**', route => {
    errors.push('Unexpected external weather request')
    return route.abort()
  })
  const button = name => page.getByRole('button', { name, exact: true })
  async function shot(name) {
    await page.evaluate(() => document.fonts.ready)
    await page.locator('main img:visible').evaluateAll(images => Promise.all(images.map(img => {
      img.loading = 'eager'
      return img.decode()
    })))
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - innerWidth)
    assert.ok(overflow <= 1, name + ' overflows at ' + width + 'px')
    if (name === 'TravelPlan') {
      await page.evaluate(() => window.scrollTo(0, 0))
      await page.screenshot({ path: 'test-results/TravelPreview-' + width + '.png' })
    }
    await page.screenshot({ path: 'test-results/' + name + '-' + width + '.png', fullPage: true })
  }

  await page.goto(process.env.BASE_URL || 'http://127.0.0.1:5173')
  await button('Travel').click()
  await button('Add clothes').waitFor()
  await seedCloset(page)
  await page.reload()
  await page.getByLabel('Destination').fill('Kyoto')
  const departure = await page.getByLabel('Departure').inputValue()
  const offset = days => new Date(Date.parse(departure) + days * 86400000).toISOString().slice(0, 10)
  const end = page.getByLabel('Return')
  assert.equal(await end.inputValue(), offset(2))
  await end.fill(offset(21))
  assert.ok(await button('Plan outfits').isDisabled())
  await end.fill(offset(6))
  await page.getByLabel('Bring along').selectOption('jacket')
  await shot('TravelSetup')
  await button('Plan outfits').click()
  await page.getByLabel('Day 2 activity').selectOption('Dinner')
  await page.getByLabel('Day 7 activity').waitFor()
  await shot('TravelPlan')
  const dayTwo = () => page.locator('.tripDay').nth(1).locator('img').evaluateAll(images => images.map(img => img.alt))
  const dinner = await dayTwo()
  assert.equal(dinner[0], 'Stripe shirt')
  await button('Swap look day 2').click()
  const swapped = await dayTwo()
  assert.notDeepEqual(swapped.slice(0, 2), dinner.slice(0, 2))
  const packing = page.locator('.packing')
  const garments = packing.locator('input[aria-label]')
  const names = await garments.evaluateAll(boxes => boxes.map(box => box.ariaLabel))
  assert.equal(names.length, new Set(names).size)
  const jacket = packing.getByRole('checkbox', { name: /Work jacket/ })
  assert.equal(await jacket.count(), 1)
  await jacket.check()
  const second = packing.getByRole('checkbox', { name: /shirt|tee|jeans|chinos/ }).first()
  await second.check()
  const checked = packing.getByRole('checkbox', { checked: true })
  assert.equal(await checked.count(), 2)
  await button('Swap shoes day 2').click()
  const alternate = await dayTwo()
  assert.deepEqual(alternate.slice(0, 2), swapped.slice(0, 2))
  assert.notEqual(alternate[2], swapped[2])
  assert.equal(await checked.count(), 2)
  assert.ok(await jacket.isChecked())
  await page.reload()
  await jacket.waitFor()
  assert.equal(await checked.count(), 2)
  assert.ok(await jacket.isChecked())
  assert.deepEqual(await dayTwo(), alternate)
  await shot('TravelPacked')
  await packing.scrollIntoViewIfNeeded()
  await page.screenshot({ path: 'test-results/TravelChecklist-' + width + '.png' })
  const firstDay = await page.locator('.tripDay').first().locator('img').count()
  const beforeTransit = await garments.count()
  await page.getByLabel('Wear the first outfit in transit').check()
  assert.equal(await garments.count(), beforeTransit - firstDay)
  assert.equal(await page.getByLabel('Day 2 activity').inputValue(), 'Dinner')
  await button('Edit trip').click()
  assert.equal(await page.getByLabel('Destination').inputValue(), 'Kyoto')
  assert.equal(await end.inputValue(), offset(6))
  await button('Cancel').click()
  await jacket.waitFor()
  assert.ok(await jacket.isChecked())
  await page.route('https://geocoding-api.open-meteo.com/**',route=>route.fulfill({json:{
    results:[{name:'Kyoto',country:'Japan',latitude:35.01,longitude:135.76}]
  }}))
  let offline=false
  await page.route('https://api.open-meteo.com/**',route=>offline?route.abort():route.fulfill({json:{
    daily:{time:[departure,offset(1)],apparent_temperature_max:[12,24],precipitation_probability_max:[80,10]}
  }}))
  async function useWeather(){
    await button('Edit trip').click()
    await button('Plan with destination weather').click()
    await button('Kyoto, Japan →').click()
  }
  await useWeather()
  await page.getByText('12°C · Wet').waitFor()
  assert.equal(await page.getByText('Forecast unavailable',{exact:true}).count(),5)
  await page.locator('.tripDay').first().getByText('Work jacket').waitFor()
  await page.reload()
  await page.getByText('12°C · Wet').waitFor()
  offline=true
  await useWeather()
  await page.getByText(/Forecast unavailable. Outfits planned/).waitFor()
  await page.getByLabel('Day 7 activity').waitFor()
  assert.deepEqual(errors, [])
  await page.close()
  console.log('Travel passed at ' + width + 'px')
}

const browser = await chromium.launch({ channel: 'chrome' })
try {
  for (const [width, height] of [[390, 844], [768, 1024], [1440, 960]]) await check(browser, width, height)
} finally {
  await browser.close()
}
