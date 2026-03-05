export const delay = (ms: number): Promise<void> =>
  new Promise((resolve) => setTimeout(resolve, ms));

export const randomDelay = (): Promise<void> =>
  delay(800 + Math.random() * 700);

export const randomSuccess = (successRate = 0.85): boolean =>
  Math.random() < successRate;
