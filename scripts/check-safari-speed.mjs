// Start safaridriver on 4452 (or set SAFARI_WEBDRIVER); remote automation must be enabled.
// Sequential foreground tests avoid Safari's concurrent-tab audio suspension.
import {execFile} from 'node:child_process';import {promisify} from 'node:util';
const run=promisify(execFile);for(const title of ['Kohnut Charm','Cloud Again']){const result=await run(process.execPath,['--experimental-strip-types','scripts/check-safari-clock.mjs'],{env:{...process.env,SAFARI_TRACK:title},timeout:180000});process.stdout.write(result.stdout);process.stderr.write(result.stderr);}
