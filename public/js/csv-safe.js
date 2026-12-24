(function (root, factory) {
  'use strict';
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  else root.SiteCsv = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';
  function csvCell(value) {
    var text = String(value == null ? '' : value);
    // Preserve text and neutralize spreadsheet formula prefixes before quoting.
    if (/^[\s\uFEFF]*[=+\-@\uFF1D\uFF0B\uFF0D\uFF20]/.test(text) || /^[\t\r\n]/.test(text)) text = "'" + text;
    return '"' + text.replace(/"/g, '""') + '"';
  }
  return {csvCell:csvCell};
});
