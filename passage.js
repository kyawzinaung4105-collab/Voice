const sentenceSegmenter = new Intl.Segmenter("my", { granularity: "sentence" });
const wordSegmenter = new Intl.Segmenter("my", { granularity: "word" });
const graphemeSegmenter = new Intl.Segmenter("my", { granularity: "grapheme" });

function segmentEnds(segmenter, text) {
  return new Set(Array.from(segmenter.segment(text), ({ index, segment }) => index + segment.length));
}

export function splitPassage(text, maxChunkCharacters) {
  if (!Number.isInteger(maxChunkCharacters) || maxChunkCharacters < 1) {
    throw new RangeError("The speech segment limit must be a positive integer.");
  }

  const sentenceEnds = segmentEnds(sentenceSegmenter, text);
  const wordEnds = segmentEnds(wordSegmenter, text);
  const clauseEnds = new Set();
  for (const { index, 0: mark } of text.matchAll(/[။]+[”’"')\]】»]*|\r\n|[\r\n]/gu)) {
    sentenceEnds.add(index + mark.length);
  }
  for (const { index, 0: mark } of text.matchAll(/၊[”’"')\]】»]*/gu)) {
    clauseEnds.add(index + mark.length);
  }

  const graphemes = Array.from(graphemeSegmenter.segment(text), ({ index, segment }) => ({
    end: index + segment.length,
    length: Array.from(segment).length,
  }));
  const chunks = [];
  let start = 0;
  while (start < graphemes.length) {
    let next = start;
    let length = 0;
    let sentence = start;
    let clause = start;
    let word = start;

    while (next < graphemes.length && length + graphemes[next].length <= maxChunkCharacters) {
      const { end, length: graphemeLength } = graphemes[next];
      length += graphemeLength;
      next++;
      if (sentenceEnds.has(end)) sentence = next;
      if (clauseEnds.has(end)) clause = next;
      if (wordEnds.has(end)) word = next;
    }
    if (next === start) {
      throw new Error("One text character has too many combined marks to synthesize.");
    }

    const end = next === graphemes.length
      ? next
      : [sentence, clause, word].find((boundary) => boundary > start) ?? next;
    chunks.push(text.slice(start === 0 ? 0 : graphemes[start - 1].end, graphemes[end - 1].end));
    start = end;
  }
  return chunks;
}
