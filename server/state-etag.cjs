'use strict';

var crypto = require('crypto');

function etagForPayload(payload) {
  // JSONB does not preserve object property order. Arrays, unlike objects,
  // retain their order because it can carry meaning (e.g. gallery ordering).
  var s = JSON.stringify(payload == null ? null : payload, function (_key, value) {
    if (!value || typeof value !== 'object' || Array.isArray(value)) return value;
    var ordered = Object.create(null);
    Object.keys(value).sort().forEach(function (key) { ordered[key] = value[key]; });
    return ordered;
  });
  return crypto.createHash('sha256').update(s).digest('hex').slice(0, 24);
}

function keyEtags(state, keys) {
  var out = {};
  (keys || []).forEach(function (k) {
    if (state[k] !== undefined) out[k] = etagForPayload(state[k]);
  });
  return out;
}

module.exports = {
  etagForPayload: etagForPayload,
  keyEtags: keyEtags
};
