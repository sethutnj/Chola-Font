// Only for the tests: a file built like a JPEG, in base64
export function jpeg(size, fill = 'A', { notes, behind = '' } = {}) {
  const part = (mark, words) => Buffer.concat([Buffer.from([0xff, mark, (words.length + 2) >> 8, (words.length + 2) & 255]), Buffer.from(words, 'latin1')])
  return Buffer.concat([
    Buffer.from([0xff, 0xd8]), part(0xe0, 'JFIF\0\x01\x01\0\0\x01\0\x01\0\0'), ...(notes ? [part(0xe1, notes), part(0xfe, notes)] : []),
    part(0xda, '\x01\x01\0\0?\0'), Buffer.from(fill.repeat(size)), Buffer.from([0xff, 0xd9]), Buffer.from(behind),
  ]).toString('base64')
}
