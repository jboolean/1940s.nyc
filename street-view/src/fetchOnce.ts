import { existsSync } from 'node:fs';
import { mkdir, open, rename, rm } from 'node:fs/promises';
import path from 'node:path';

const USER_AGENT =
  'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/140.0.0.0 Safari/537.36';
const SITE = '1940s.nyc';

/** The photo and tile servers want to see the site; nobody else is told. */
const headersFor = (url: string): Record<string, string> => ({
  'User-Agent': USER_AGENT,
  ...(new URL(url).hostname.endsWith(SITE) && { Referer: `https://${SITE}/` }),
});

/**
 * Downloads a URL to a file unless the file is already stored.
 * The `.part` file is created exclusively, so it is both the lock against a
 * second process and the evidence of a crash. A leftover one stops the run:
 * whether to request that file again is a person's decision.
 *
 * @returns whether a request was made
 */
export const fetchOnce = async (url: string, file: string) => {
  if (existsSync(file)) return false;

  await mkdir(path.dirname(file), { recursive: true });
  const partFile = `${file}.part`;
  const part = await open(partFile, 'wx').catch((error) => {
    throw new Error(
      `${partFile} exists: another run is downloading it, or one crashed`,
      { cause: error }
    );
  });

  try {
    // Another process may have finished between the first check and the lock.
    if (existsSync(file)) {
      await rm(partFile);
      return false;
    }
    const response = await fetch(url, { headers: headersFor(url) });
    if (!response.ok) throw new Error(`${response.status} for ${url}`);
    await part.writeFile(Buffer.from(await response.arrayBuffer()));
    await part.sync();
    await rename(partFile, file);
    return true;
  } catch (error) {
    await rm(partFile, { force: true });
    throw error;
  } finally {
    await part.close();
  }
};
