'use strict';
const {test,expect}=require('@playwright/test');
test('SEO metadata remains canonical after rendering and private pages have noindex',async({page})=>{
  await page.goto('/');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://www.betimcorbrazil.com.br/');
  await expect(page.locator('meta[property="og:url"]')).toHaveAttribute('content','https://www.betimcorbrazil.com.br/');
  await page.goto('/evento.html?id=1');
  await expect(page.locator('h1')).toContainText('Encontro Cultural');
  await expect(page.locator('link[rel=canonical]')).toHaveAttribute('href','https://www.betimcorbrazil.com.br/evento.html?id=1');
  await expect(page).toHaveTitle('Encontro Cultural | Betim Cor Brazil');
  const r=await page.goto('/area-membros.html');
  expect(r.headers()['x-robots-tag']).toContain('noindex');
});
