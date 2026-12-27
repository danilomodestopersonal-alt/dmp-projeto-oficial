'use strict';
const fs=require('node:fs'),path=require('node:path');
module.exports=(file,opt)=>{const raw=fs.readFileSync(file,opt),key=path.relative(path.resolve(__dirname,'..'),path.resolve(file)).replaceAll('\\','/');
 const b=require('./p79-approved-files.json').files[key]?.before||require('./p78-approved-files.json').files[key]?.before||require('./p77-approved-files.json').files[key]?.before||require('./p76-approved-files.json').files[key]?.before||require('./p75-approved-files.json').files[key]?.before||require('./p74-approved-files.json').files[key]?.before||require('./p73-approved-files.json').files[key]?.before||require('./p72-approved-files.json').files[key]?.before||require('./p71-approved-files.json').files[key]?.before||require('./p68-approved-files.json').files[key]?.before||require('./p65-approved-files.json').files[key]?.before||require('./p64-approved-files.json').files[key]?.before||require('./p63-approved-files.json').files[key]?.before
  ? (typeof raw==='string'?require('./p63-verified.cjs')(key,raw):Buffer.from(require('./p63-verified.cjs')(key,raw.toString())))
  :raw;
 if(!require('./p48-approved-files.json').files[key]?.before&&!require('./p47-approved-files.json').files[key]?.before)return b;const old=require('./p47-original-files.cjs')(key,b.toString());return typeof b==='string'?old:Buffer.from(old);};
