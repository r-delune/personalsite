// Write a proposal beside private inputs; never replace reviewed authoring.
import{readFile,writeFile}from'node:fs/promises';
import{digest,reimportAuthoring}from'./track-authoring.mjs';
const [authoringFile,anchorsFile,projectFile,proposalFile]=process.argv.slice(2);
if(!proposalFile)throw Error('Usage: node scripts/reimport-track-authoring.mjs authoring.json anchors.json project.als new-proposal.json');
const a=JSON.parse(await readFile(authoringFile,'utf8')),data=JSON.parse(await readFile(anchorsFile,'utf8'));
const result=reimportAuthoring(a,data.locators??data,digest(await readFile(projectFile)));
if(result.proposal)await writeFile(proposalFile,JSON.stringify(result.proposal,null,2)+'\n',{flag:'wx'});
console.log(JSON.stringify({report:result.report,proposalWritten:!!result.proposal,lastGoodUntouched:true},null,2));
if(!result.proposal)process.exitCode=1;
