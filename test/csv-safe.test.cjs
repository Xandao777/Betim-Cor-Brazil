'use strict';
const {csvCell}=require('../public/js/csv-safe.js');
test('CSV neutralizes formula markers, even after whitespace',()=>{
  for(const value of ['=1+1','+1','-2','@SUM(A1)','\t=2','  =2','\r=2','\n=2','＝1','＋1','－1','＠1']) {
    expect(csvCell(value)).toBe('"\''+value+'"');
  }
});
test('CSV quotes delimiters and preserves ordinary text, quotes and numbers',()=>{
  expect(csvCell('a;b"c')).toBe('"a;b""c"');
  expect(csvCell(42)).toBe('"42"');
  expect(csvCell(null)).toBe('""');
  expect(csvCell('Normal')).toBe('"Normal"');
});
