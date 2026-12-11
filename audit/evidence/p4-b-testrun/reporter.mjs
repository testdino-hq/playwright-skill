export default class { async preprocess({ suite, testRun }) { for (const t of suite.allTests()) testRun.fail(t, 'quarantined'); } }
