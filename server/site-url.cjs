'use strict';
const {URL}=require('node:url');

// One known public origin. Ignore the legacy Railway URL when creating SEO and
// password recovery links. An explicit future domain can be configured safely.
const DEFAULT_ORIGIN='https://www.betimcorbrazil.com.br';
function origin() {
  const candidate=(process.env.SITE_CANONICAL_URL || DEFAULT_ORIGIN).trim();
  try {
    const url=new URL(candidate);
    if(url.protocol==='https:'&&!url.username&&!url.password&&!url.search&&!url.hash&&url.pathname==='/') return url.origin;
  } catch (_e) {}
  return DEFAULT_ORIGIN;
}
function absolute(value) {
  try {
    const url=new URL(String(value||'/'),origin()+'/');
    return (url.protocol==='https:'||url.protocol==='http:')&&!url.username&&!url.password ? url.href : '';
  } catch (_e) { return ''; }
}
module.exports={DEFAULT_ORIGIN,origin,absolute};
