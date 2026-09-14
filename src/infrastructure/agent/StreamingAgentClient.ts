import { getServerUrl } from '../../api';
import type { AgentClient, AgentReply, AgentReplyRequest, AgentStreamHandlers } from './types';
import { readUtf8Stream } from './readUtf8Stream';

const STREAM_PATH = '/streamingResponse';

export class StreamingAgentClient implements AgentClient {
  constructor(
    private readonly baseUrl: string = getServerUrl(),
    private readonly fetchImpl: typeof fetch = fetch,
  ) {}

  async reply(
    request: AgentReplyRequest,
    handlers?: AgentStreamHandlers,
  ): Promise<AgentReply> {
    const response = await this.fetchImpl(`${this.baseUrl}${STREAM_PATH}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        message: request.text,
        context: request.context,
      }),
      reactNative: { textStreaming: true },
    });

    if (!response.ok) {
      throw new Error(`agent_http_${response.status}`);
    }

    const text = await readUtf8Stream(response.body, handlers?.onChunk);
    if (!text.trim()) {
      throw new Error('agent_empty');
    }
    return { text };
  }
}
