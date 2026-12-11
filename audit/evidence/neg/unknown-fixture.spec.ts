import { test } from '@playwright/test';

// core/service-workers-and-pwa.md:110 imports test from @playwright/test but asks for swContext.
test('uses a fixture from another file', async ({ swContext }: any) => {});
