// Server-Sent Events: encoding (server) and an incremental parser (client, and tests).

export function encodeSSE(event: string, data: unknown): string {
  // JSON.stringify never emits a raw newline, so the payload always fits on one data line.
  return `event: ${event}\ndata: ${JSON.stringify(data)}\n\n`;
}

// Returns a function to feed text chunks into as they arrive. Calls `onEvent` once per complete
// event, however the chunks happen to be split. Blocks without an event name are ignored.
export function createSSEParser(onEvent: (event: string, data: unknown) => void) {
  let buffer = '';
  return (chunk: string) => {
    buffer += chunk.replace(/\r\n/g, '\n');
    let end: number;
    while ((end = buffer.indexOf('\n\n')) !== -1) {
      const block = buffer.slice(0, end);
      buffer = buffer.slice(end + 2);
      let event = '';
      const data: string[] = [];
      for (const line of block.split('\n')) {
        if (line.startsWith('event:')) event = line.slice('event:'.length).trim();
        else if (line.startsWith('data:')) data.push(line.slice('data:'.length).trimStart());
      }
      if (event && data.length > 0) onEvent(event, JSON.parse(data.join('\n')));
    }
  };
}
