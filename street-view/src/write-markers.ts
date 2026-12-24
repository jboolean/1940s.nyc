/**
 * Writes the viewer's object markers again from the records of a block.
 * Usage: node src/write-markers.ts <block>
 */
import { blockFromArgs } from './block.ts';
import { rewriteMarkers } from './markers.ts';

await rewriteMarkers(blockFromArgs());
