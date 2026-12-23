const t=(s,e)=>s instanceof Error&&s.message||typeof s=="object"&&s!==null&&"message"in s&&typeof s.message=="string"?s.message:e;export{t as g};
