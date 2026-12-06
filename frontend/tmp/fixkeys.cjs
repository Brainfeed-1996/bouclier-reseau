const fs = require('fs');
const path = require('path');
const parser = require('@babel/parser');
const traverse = require('@babel/traverse').default;

function processFile(file) {
  const code = fs.readFileSync(file,'utf8');
  let ast;
  try {
    ast = parser.parse(code, { sourceType:'module', plugins:['typescript','jsx'] });
  } catch(e){ console.log('PARSE ERR', file, e.message); return 0; }
  const edits = [];
  let count = 0;
  traverse(ast, {
    CallExpression(p) {
      const callee = p.get('callee');
      if (!callee.isMemberExpression()) return;
      if (!callee.get('property').isIdentifier({name:'map'})) return;
      const cb = p.get('arguments.0');
      if (!cb.isFunctionExpression() && !cb.isArrowFunctionExpression()) return;
      let jsxNode = null;
      const body = cb.get('body');
      if (body.isJSXElement()) jsxNode = body.node;
      else if (body.isBlockStatement()) {
        body.get('body').forEach(s => {
          if (s.isReturnStatement()) {
            const arg = s.get('argument');
            if (arg.isJSXElement()) jsxNode = arg.node;
          }
        });
      }
      if (!jsxNode) return;
      const hasKey = jsxNode.openingElement.attributes.some(a => a.type==='JSXAttribute' && a.name && a.name.name==='key');
      if (hasKey) return;
      const params = cb.get('params');
      let indexName = null;
      if (params.length >= 2) {
        indexName = params[1].node.name || (params[1].node.id && params[1].node.id.name);
      } else {
        indexName = 'index';
        if (params.length === 1) {
          const end = params[0].node.end;
          edits.push({start:end, end:end, text:', index'});
        } else {
          const src = code.slice(cb.node.start, cb.node.start+60);
          const parenIdx = src.indexOf('(');
          const insertPos = cb.node.start + parenIdx + 1;
          edits.push({start:insertPos, end:insertPos, text:'index'});
        }
      }
      if (!indexName) indexName = 'index';
      const oe = jsxNode.openingElement;
      let pos = oe.end - 1;
      while (pos >= oe.start && code[pos] !== '>') pos--;
      edits.push({start:pos, end:pos, text: ` key={${indexName}}`});
      count++;
    }
  });
  edits.sort((a,b)=>b.start-a.start);
  let out = code;
  for (const e of edits) {
    out = out.slice(0,e.start) + e.text + out.slice(e.end);
  }
  if (count>0) fs.writeFileSync(file,out);
  return count;
}

const files = [];
function walk(d){ for (const f of fs.readdirSync(d)){ const p=path.join(d,f); const s=fs.statSync(p); if(s.isDirectory()) walk(p); else if(/\.(tsx?|jsx?)$/.test(f)) files.push(p);} }
walk('src');
let total=0;
for (const f of files) { const c=processFile(f); if(c){ total+=c; console.log(f, c); } }
console.log('TOTAL', total);
