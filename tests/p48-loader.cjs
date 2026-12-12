'use strict';
// Use Next's bundled webpack and the project's TypeScript for a local-only React fixture.
const ts=require('typescript');
module.exports=function(source) {
 if(this.resourcePath.endsWith('.module.css')){
  const classes={};
  const css=source.replace(/\.([a-zA-Z][\w-]*)/g,(_,k)=>'.'+(classes[k]='annual_'+k));
  return 'const style=document.createElement("style");style.textContent='+JSON.stringify(css)+';document.head.appendChild(style);export default '+JSON.stringify(classes)+';';
 }
 return ts.transpileModule(source,{fileName:this.resourcePath,compilerOptions:{target:ts.ScriptTarget.ES2022,module:ts.ModuleKind.ESNext,jsx:ts.JsxEmit.ReactJSX}}).outputText;
};
