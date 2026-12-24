'use strict';
const { test, expect } = require('@playwright/test');

test('identidade, fundação e dados institucionais nas páginas públicas', async ({ page }) => {
  await page.goto('/');
  await expect(page.locator('#hero-kicker-confirmado')).toContainText('MOVIMENTO NEGRO');
  await expect(page.locator('[data-institucional="historia"]')).toContainText('10 de novembro de 1995');
  await expect(page.locator('.footer')).toContainText('13.482.012/0001-41');
  await page.goto('/contato.html');
  await expect(page.getByRole('link', { name: 'WhatsApp' }).first()).toHaveAttribute('href', 'https://wa.me/5531997190021');
  await expect(page.locator('[data-institucional="email"]').first()).toHaveText('flaviojanuariogeral@gmail.com');
  await expect(page.locator('main')).toContainText('José Correia Domingos');
  await page.goto('/voluntariado.html');
  await expect(page.locator('#voluntariado-intro')).toContainText('18 anos');
  await page.goto('/filiacao.html');
  await expect(page.locator('main')).toContainText('R$ 20,00');
  await expect(page.locator('main')).toContainText('comissão');
  await expect(page.locator('input[name="cpf"]')).toHaveCount(0);
});

test('doação permite valor livre sem divulgar meio de pagamento não confirmado', async ({ page }) => {
  await page.goto('/doar.html');
  await expect(page.locator('#secao-pix')).toBeHidden();
  await expect(page.locator('#valor-outro')).toBeVisible();
  await expect(page.locator('main')).not.toContainText('O pagamento é feito por PIX');
  await expect(page.locator('main')).not.toContainText('R$ 25');
});


test('registra intenção de valor livre em ambiente local', async ({ page }) => {
  await page.goto('/doar.html');
  await page.locator('#valor-outro').fill('42.50');
  await page.locator('#email-doacao').fill('teste@example.invalid');
  await page.locator('#consent-doacao').check();
  const envio = page.waitForResponse(r => r.url().endsWith('/api/form/doacao') && r.request().method() === 'POST');
  await page.locator('#form-doacao button[type="submit"]').click();
  expect((await envio).ok()).toBeTruthy();
  await expect(page.locator('#valor-outro')).toBeVisible();
  await expect(page.locator('#valor-outro')).toHaveValue('');
});
