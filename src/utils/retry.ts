import { AxiosError } from 'axios';

interface RetryOptions {
  maxRetries?: number;
  initialDelay?: number;
  maxDelay?: number;
  backoffMultiplier?: number;
}

const DEFAULT_OPTIONS: Required<RetryOptions> = {
  maxRetries: 3,
  initialDelay: 1000, // 1 second
  maxDelay: 10000, // 10 seconds
  backoffMultiplier: 2
};

/**
 * Retry a function with exponential backoff
 * Useful for handling temporary server errors (502, 503)
 */
export async function retryWithBackoff<T>(
  fn: () => Promise<T>,
  options: RetryOptions = {}
): Promise<T> {
  const opts = { ...DEFAULT_OPTIONS, ...options };
  let lastError: Error;
  let delay = opts.initialDelay;

  for (let attempt = 0; attempt <= opts.maxRetries; attempt++) {
    try {
      return await fn();
    } catch (error: any) {
      lastError = error;

      // Only retry on server errors (502, 503, 504) or timeouts
      const shouldRetry =
        (error.response?.status === 502 ||
         error.response?.status === 503 ||
         error.response?.status === 504 ||
         error.code === 'ECONNABORTED' ||
         error.code === 'ETIMEDOUT') &&
        attempt < opts.maxRetries;

      if (!shouldRetry) {
        throw error;
      }

      console.log(`⚠️ Retry attempt ${attempt + 1}/${opts.maxRetries} after ${delay}ms (Status: ${error.response?.status || error.code})`);

      // Wait before retrying
      await new Promise(resolve => setTimeout(resolve, delay));

      // Increase delay for next attempt (exponential backoff)
      delay = Math.min(delay * opts.backoffMultiplier, opts.maxDelay);
    }
  }

  throw lastError!;
}
