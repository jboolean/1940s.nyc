const LINE_STEP = 50;
const LABEL_STEP = 100;

/** An SVG of labelled lines that lets a model read off pixel positions. */
export const gridOverlay = (width: number, height: number) => {
  const shapes: string[] = [];
  for (let at = 0; at <= Math.max(width, height); at += LINE_STEP) {
    const labelled = at % LABEL_STEP === 0;
    const style = `stroke="${labelled ? 'red' : 'lime'}" stroke-width="1" opacity="0.5"`;
    shapes.push(
      `<line x1="${at}" x2="${at}" y1="0" y2="${height}" ${style}/>`,
      `<line y1="${at}" y2="${at}" x1="0" x2="${width}" ${style}/>`
    );
    if (labelled) {
      shapes.push(
        `<text x="${at + 2}" y="14">${at}</text>`,
        `<text x="2" y="${at - 2}">${at}</text>`
      );
    }
  }
  return Buffer.from(
    `<svg xmlns="http://www.w3.org/2000/svg" width="${width}" height="${height}" font-size="15" font-family="sans-serif" fill="yellow">${shapes.join('')}</svg>`
  );
};
