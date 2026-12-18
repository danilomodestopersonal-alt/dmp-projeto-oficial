'use strict';
// Shared by Next and the standalone daily runner. Never export auth state.
const {createHash}=require('node:crypto');
const sensitive=[/^access_v1$/i,/^finance_(?:pin|trust)_/i,/strava_connection/i,/oauth/i,/token/i,/credential/i,/secret/i];
const isSensitiveId=id=>sensitive.some(pattern=>pattern.test(id));
const backupExcludedId=id=>/^finance_pin_/i.test(id)?'finance_pin_*':/^finance_trust_/i.test(id)?'finance_trust_*':id;
const stableJson=value=>value===null||typeof value!=='object'?JSON.stringify(value):Array.isArray(value)?'['+value.map(stableJson).join(',')+']':'{'+Object.keys(value).sort().map(key=>JSON.stringify(key)+':'+stableJson(value[key])).join(',')+'}';
const backupChecksum=value=>createHash('sha256').update(stableJson(value)).digest('hex');
module.exports={isSensitiveId,backupExcludedId,backupChecksum};
