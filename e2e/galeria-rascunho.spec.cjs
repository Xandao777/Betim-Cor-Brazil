'use strict';
const {test,expect}=require('@playwright/test');

test('an empty legacy gallery entry can be saved as a draft, not published',async({page})=>{
  await page.goto('/admin/index.html');
  await page.fill('#admin-usuario','admin');
  await page.fill('#admin-senha','admin123');
  await page.locator('button[type=submit]').click();
  await page.waitForURL(/painel\.html/);
  await expect(page.locator('#admin-dashboard-cards')).toBeVisible();
  await page.locator('.admin-sidebar a[data-secao="galeria"]').click();
  await page.locator('#tabela-galeria tbody tr').filter({hasText:'Evento Cultural 2024'}).getByRole('button',{name:'Editar'}).click();
  await page.locator('#galeria-publicado').uncheck();
  await expect(page.locator('#galeria-url')).toHaveValue('');
  const response=page.waitForResponse(r=>r.url().endsWith('/api/state/gallery')&&r.request().method()==='PUT',{timeout:6000});
  await page.locator('#form-galeria button[type=submit]').click();
  expect((await response).status()).toBe(200);
  await expect(page.locator('#tabela-galeria tbody tr').filter({hasText:'Evento Cultural 2024'})).toContainText('Rascunho');
  await page.locator('#tabela-galeria tbody tr').filter({hasText:'Evento Cultural 2024'}).getByRole('button',{name:'Editar'}).click();
  await page.locator('#galeria-publicado').check();
  await page.locator('#form-galeria button[type=submit]').click();
  await expect(page.getByText('Envie um ficheiro ou informe uma URL.',{exact:true})).toBeVisible();
});
