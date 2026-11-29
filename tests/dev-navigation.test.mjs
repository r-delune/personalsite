import test from 'node:test';
import assert from 'node:assert/strict';
import { developmentSections } from '../scripts/development-sections.mjs';
import { devLinks,toolLinks,currentDevLink, worksheetRedirect, worksheetTarget } from '../src/lab/dev-navigation.mjs';

const url = path => new URL(path, 'http://127.0.0.1:4357');
test('retired routes redirect temporarily, preserve album and playback, and never accept an external target', () => {
  for (const path of ['/albums', '/unreleased', '/albums/', '/unreleased/']) {
    assert.equal(worksheetRedirect(url(path)), '/worksheet');
    assert.equal(worksheetRedirect(url(`${path}?album=V%C5%A9&tune=t1&play=t2`)), '/worksheet?album=vu&tune=t1&play=t2');
  }
  assert.equal(worksheetRedirect(url('/albums?next=https://example.com')), '/worksheet');
  assert.equal(worksheetRedirect(url('/__albums')), null);
  assert.equal(worksheetRedirect(url('/music')), null);
  let middleware;
  developmentSections().hooks['astro:server:setup']({server:{middlewares:{use(fn){middleware=fn;}}}});
  const response = {headers:{},ended:false,setHeader(key,value){this.headers[key]=value;},end(){this.ended=true;}};
  middleware({url:'/albums?album=vu'},response,()=>assert.fail('redirect must end response'));
  assert.equal(response.statusCode,302);
  assert.equal(response.headers.Location,'/worksheet?album=vu');
  assert.equal(response.headers['Cache-Control'],'no-store');
  assert(response.ended);
  let passed=false;
  middleware({url:'/__albums'},response,()=>{passed=true;});
  assert(passed);
});

test('worksheet links override remembered albums, resolve accented slugs, open tunes and retain play', () => {
  const albums=['Vũ','Dream Returner'];
  const tracks=[{id:'a',albums:['Vũ']},{id:'b',albums:['Dream Returner'],skipped:true}];
  const target=(search,remembered='Dream Returner')=>worksheetTarget(new URLSearchParams(search),albums,tracks,remembered);
  assert.deepEqual(target('album=vu'),{album:'Vũ',tune:'',play:''});
  assert.equal(target('album=dream-returner').album,'Dream Returner');
  assert.equal(target('album=missing').album,'');
  assert.equal(target('').album,'Dream Returner');
  assert.deepEqual(target('album=vu&tune=a&play=a'),{album:'Vũ',tune:'a',play:'a'});
  assert.deepEqual(target('album=vu&tune=b'),{album:'',tune:'b',play:''});
  assert.equal(target('tune=missing').tune,'');
  assert.equal(target('play=a').play,'a');
});

test('current tool highlights nested writing while keeping stage lab distinct from its tools', () => {
  assert.equal(currentDevLink('/writing/desk'),'/writing');
  assert.equal(currentDevLink('/writing/saved-piece'),'/writing');
  assert.equal(currentDevLink('/lab/weather'),'/lab/weather');
  assert.equal(currentDevLink('/lab/faces'),'/lab/faces');
  assert.equal(currentDevLink('/lab/'),'/lab');
  assert.equal(currentDevLink('/'),undefined);
});

test('development route registration remains absent from production builds', () => {
  const routes=[];
  const hook=developmentSections().hooks['astro:config:setup'];
  hook({command:'build',injectRoute:route=>routes.push(route)});
  assert.deepEqual(routes,[]);
  hook({command:'dev',injectRoute:route=>routes.push(route)});
  assert.deepEqual(routes.map(route=>route.pattern),['/writing','/writing/[slug]']);
});

test('top bar keeps three main tools and the audited specialist tools are in Tools',()=>{assert.deepEqual(devLinks.map(([name])=>name),['Worksheet','Storyboard','Writing']);assert.deepEqual(toolLinks.map(([,href])=>href),['/lab/weather','/lab/surfaces','/sky','/lab/faces','/photo-review','/cues','/lab','/studio']);});
