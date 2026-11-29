import {test} from 'node:test';
import assert from 'node:assert/strict';
import {titleTravel,TITLE_TRAVEL_SECONDS} from '../src/components/stage/title-travel.ts';
test('title holds then travels continuously and stays docked; reduced motion docks immediately',()=>{
 assert.equal(titleTravel(5.2,2.2,3),0);let previous=0;
 for(let i=0;i<=270;i++){const q=titleTravel(5.2+i/100,2.2,3);assert(q>=previous&&q-previous<.01);previous=q;}
 assert.equal(titleTravel(5.2+TITLE_TRAVEL_SECONDS,2.2,3),1);assert.equal(titleTravel(100,2.2,3),1);assert.equal(titleTravel(0,2.2,3,true),1);
});
