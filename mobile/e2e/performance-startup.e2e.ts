import { device, waitFor, element, by } from 'detox';

describe('Performance – Startup', () => {
  beforeAll(async () => {
    await device.terminateApp();
  });

  it('launches to main screen in <3s', async () => {
    const start = Date.now();
    await device.launchApp({ newInstance: true });
    await waitFor(element(by.id('main-screen'))).toBeVisible().withTimeout(3000);
    const elapsed = Date.now() - start;
    // Logs for tracking in CI/CD or local
    console.log('Startup Time (ms):', elapsed);
    expect(elapsed).toBeLessThan(3000);
  });
});
