// Compares executable frame/story bodies with the cleanup baseline after normalizing session-state access.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {readFile,writeFile} from 'node:fs/promises';
import ts from 'typescript';

const baseline=process.argv[2]??'d0a59dc';
const before=ts.createSourceFile('before.ts',execFileSync('git',['show',`${baseline}:src/components/stage/runtime.ts`],{encoding:'utf8'}),ts.ScriptTarget.Latest,true,ts.ScriptKind.TS);
const files=['frame-signals','frame-visuals','frame-render','frame-scheduler','story-session'];
const after=await Promise.all(files.map(async name=>ts.createSourceFile(name+'.ts',await readFile(`src/components/stage/${name}.ts`,'utf8'),ts.ScriptTarget.Latest,true,ts.ScriptKind.TS)));
function functions(source){
  const found=new Map();
  function visit(node){
    if(ts.isFunctionDeclaration(node)&&node.name)found.set(node.name.text,node);
    if(ts.isVariableDeclaration(node)&&ts.isIdentifier(node.name)&&node.initializer&&(ts.isArrowFunction(node.initializer)||ts.isFunctionExpression(node.initializer)))found.set(node.name.text,node.initializer);
    ts.forEachChild(node,visit);
  }
  visit(source);return found;
}
const oldFunctions=functions(before),newFunctions=new Map(after.flatMap(source=>[...functions(source)]));
const helper=newFunctions.get('applyFrameVisuals');
assert(helper?.body&&ts.isBlock(helper.body));
const helperStatements=helper.body.statements.slice(0,-1);
assert(ts.isReturnStatement(helper.body.statements.at(-1))&&helper.body.statements.at(-1).expression?.getText()==='surfaceSoloActive');
function canonical(node,expandVisuals=false){
  const transformed=ts.transform(node,[context=>{
    const visit=node=>{
      if(expandVisuals&&ts.isVariableStatement(node)&&node.declarationList.declarations.some(d=>ts.isIdentifier(d.name)&&d.name.text==='surfaceSoloActive'&&d.initializer&&ts.isCallExpression(d.initializer)&&ts.isPropertyAccessExpression(d.initializer.expression)&&d.initializer.expression.name.text==='applyFrameVisuals'))return helperStatements.map(statement=>ts.visitNode(statement,visit));
      if(ts.isPropertyAccessExpression(node)&&ts.isIdentifier(node.expression)&&['input','context'].includes(node.expression.text))return ts.factory.createIdentifier(node.name.text);
      if(ts.isShorthandPropertyAssignment(node))return ts.factory.createPropertyAssignment(node.name,ts.factory.createIdentifier(node.name.text));
      return ts.visitEachChild(node,visit,context);
    };
    return node=>ts.visitNode(node,visit);
  }]);
  function syntax(node){
    const children=[];ts.forEachChild(node,child=>{children.push(syntax(child));});
    return [ts.SyntaxKind[node.kind],
      ts.isIdentifier(node)||ts.isLiteralExpression(node)||ts.isTemplateLiteralToken(node)?node.text:null,
      ts.isVariableDeclarationList(node)?node.flags&(ts.NodeFlags.Const|ts.NodeFlags.Let):null,
      ts.isPrefixUnaryExpression(node)||ts.isPostfixUnaryExpression(node)?node.operator:null,
      ...children];
  }
  const value=JSON.stringify(syntax(transformed.transformed[0]));transformed.dispose();return value;
}
const names=['step','applyHit','tick','commitControls','draw','publishMoon','loadStory','prepareMotion','ensureMacro','updateCaption','renderNow','loop','schedule','resize'];
const comparisons=await Promise.all(names.map(async name=>{
  const old=oldFunctions.get(name),current=newFunctions.get(name);assert(old?.body&&current?.body,`Missing body: ${name}`);
  const expected=canonical(old.body),actual=canonical(current.body,name==='step');
  if(actual!==expected){
    await writeFile(`artifacts/plan50/${name}-expected.txt`,expected);
    await writeFile(`artifacts/plan50/${name}-actual.txt`,actual);
    throw Error(`Executable statements changed in ${name}; normalized bodies saved in artifacts/plan50/`);
  }
  return {function:name,sha256:createHash('sha256').update(expected).digest('hex')};
}));
await writeFile('docs/history/plan50-frame-equivalence.json',JSON.stringify({baseline,normalization:'Ignore comments and state-owner prefixes; expand shorthand properties and inline the extracted visuals phase in its original position. Types are checked separately.',comparisons},null,2)+'\n');
console.log(`Verified ${comparisons.length} frame/story/scheduler bodies against ${baseline}; all executable statements preserved.`);
