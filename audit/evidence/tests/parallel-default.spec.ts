import { test } from '@playwright/test';
import fs from 'fs';
// no fullyParallel: both tests should land on the same worker, in order
test('pd-1', async ({}, ti) => { fs.appendFileSync('pd.log', `pd-1 w${ti.workerIndex}\n`); });
test('pd-2', async ({}, ti) => { fs.appendFileSync('pd.log', `pd-2 w${ti.workerIndex}\n`); });
