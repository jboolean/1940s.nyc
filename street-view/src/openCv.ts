import openCv from '@techstark/opencv-js';

/** OpenCV compiled to WebAssembly; its module resolves once it is ready. */
export const cv = await (openCv as unknown as Promise<typeof openCv>);
