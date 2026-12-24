'use strict';
const { test, expect } = require('@playwright/test');

test('portal do membro tem navegação própria, abre atalhos e encerra sessão', async ({ page }) => {
  await page.goto('/area-membros.html');
  await expect(page.locator('#bloco-login')).toBeVisible();
  await page.fill('#login-email', 'membro');
  await page.fill('#login-senha', 'demo123');
  await page.locator('#form-login button[type=submit]').click();
  await expect(page.locator('#bloco-dashboard')).toBeVisible();
  await expect(page.locator('body')).toHaveClass(/member-signed-in/);
  await expect(page.locator('#member-dashboard-grid')).toBeVisible();
  await page.locator('[data-member-section="documentos"]').click();
  await expect(page.locator('#secao-documentos')).toBeVisible();
  await expect(page.locator('.membro-sidebar a[data-secao="documentos"]')).toHaveAttribute('aria-current','page');
  await page.setViewportSize({width:390,height:844});
  await page.locator('#member-menu-toggle').click();
  await page.locator('.membro-sidebar a[data-secao="perfil"]').click();
  await expect(page.locator('#secao-perfil')).toBeVisible();
  await expect(page.locator('#member-menu-toggle')).toHaveAttribute('aria-expanded','false');
  await page.locator('#btn-sair').click();
  await expect(page.locator('#bloco-login')).toBeVisible();
  await expect(page.locator('body')).not.toHaveClass(/member-signed-in/);
});

test('admin prioriza indicadores, configurações ficam recolhidas e menu móvel fecha', async ({ page }) => {
  await page.goto('/admin/index.html');
  await page.fill('#admin-usuario','admin');
  await page.fill('#admin-senha','admin123');
  await page.locator('button[type=submit]').click();
  await page.waitForURL(/painel\.html/);
  await expect(page.locator('#admin-dashboard-cards')).toBeVisible();
  await expect(page.locator('#dashboard-deploy-wrap')).toBeVisible();
  expect(await page.locator('#dashboard-deploy-wrap').evaluate(e=>e.tagName==='DETAILS'&&!e.open)).toBe(true);
  const cardsTop = await page.locator('#admin-dashboard-cards').evaluate(e=>e.getBoundingClientRect().top);
  const settingsTop = await page.locator('#dashboard-deploy-wrap').evaluate(e=>e.getBoundingClientRect().top);
  expect(cardsTop).toBeLessThan(settingsTop);
  await page.locator('[data-admin-section="formularios"]').click();
  await expect(page.locator('#secao-formularios')).toBeVisible();
  await page.setViewportSize({width:390,height:844});
  await expect(page.locator('#admin-menu-toggle')).toBeVisible();
  await page.locator('#admin-menu-toggle').click();
  await page.locator('.admin-sidebar a[data-secao="eventos"]').click();
  await expect(page.locator('#secao-eventos')).toBeVisible();
  await expect(page.locator('#admin-menu-toggle')).toHaveAttribute('aria-expanded','false');
  expect(await page.evaluate(()=>globalThis.document.documentElement.scrollWidth<=globalThis.document.documentElement.clientWidth)).toBe(true);
});
