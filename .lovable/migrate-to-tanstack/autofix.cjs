// Mechanical strict-mode fixes driven by the typecheck output: bracket access for index
// signatures (TS4111), explicit `return undefined` (TS7030), `override` modifiers (TS4114).
const ts=require('typescript'),fs=require('fs');
const log=fs.readFileSync(process.argv[2],'utf8').split('\n');
const by={};
for(const l of log){const m=l.match(/^(src\/[^(]+)\((\d+),(\d+)\): error (TS4111|TS7030|TS4114)/);if(!m)continue;(by[m[1]]??=[]).push({line:+m[2],col:+m[3],code:m[4]});}
for(const f in by){
  let text=fs.readFileSync(f,'utf8');
  const sf=ts.createSourceFile(f,text,ts.ScriptTarget.Latest,true,f.endsWith('x')?ts.ScriptKind.TSX:ts.ScriptKind.TS);
  const edits=[];
  for(const e of by[f]){
    const pos=sf.getPositionOfLineAndCharacter(e.line-1,e.col-1);
    let node=(function find(n){for(const c of n.getChildren(sf)){if(c.getStart(sf)<=pos&&pos<c.getEnd())return find(c);}return n;})(sf);
    if(e.code==='TS4111'){
      const pa=node.parent;
      if(ts.isPropertyAccessExpression(pa)&&pa.name===node){
        const q=!!pa.questionDotToken; const start=q?pa.questionDotToken.getStart(sf):pa.expression.getEnd();
        edits.push({s:start,e:node.getEnd(),t:(q?'?.':'')+'["'+node.text+'"]'});
      } else console.log('skip4111',f,e.line);
    } else if(e.code==='TS7030'){
      let n=node; while(n&&!(ts.isArrowFunction(n)||ts.isFunctionExpression(n)||ts.isFunctionDeclaration(n)||ts.isMethodDeclaration(n)))n=n.parent;
      if(n&&n.body&&ts.isBlock(n.body)){const end=n.body.getEnd()-1; const ind=sf.getLineAndCharacterOfPosition(end).character; edits.push({s:end,e:end,t:'  return undefined;\n'+' '.repeat(ind)});}
      else console.log('skip7030',f,e.line);
    } else { edits.push({s:pos,e:pos,t:'override '}); }
  }
  const seen=new Set();
  edits.sort((a,b)=>b.s-a.s).forEach(x=>{const k=x.s+':'+x.e; if(seen.has(k))return; seen.add(k); text=text.slice(0,x.s)+x.t+text.slice(x.e);});
  fs.writeFileSync(f,text);
}
