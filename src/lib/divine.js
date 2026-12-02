import { createReadingPrompt, SYSTEM_PROMPT } from './prompt';

/**
 * 请求本站的占卜接口，由服务端带上模型密钥转发，并把流式文本逐段交回。
 */
export async function streamDivination({ question, cards, onDelta, signal }) {
  const response = await fetch('/api/divine', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
    },
    body: JSON.stringify({
      messages: [
        { role: 'system', content: SYSTEM_PROMPT },
        { role: 'user', content: createReadingPrompt(cards, question) },
      ],
    }),
    signal,
  });

  if (!response.ok) {
    throw new Error(await readErrorMessage(response));
  }

  if (!response.body) {
    throw new Error('模型没有返回可读取的内容。');
  }

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let buffer = '';
  let full = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) {
      break;
    }

    buffer += decoder.decode(value, { stream: true });
    const lines = buffer.split('\n');
    buffer = lines.pop() ?? '';

    for (const line of lines) {
      const piece = takeDelta(line);
      if (!piece) {
        continue;
      }
      full += piece;
      onDelta?.(full);
    }
  }

  const tail = takeDelta(buffer);
  if (tail) {
    full += tail;
    onDelta?.(full);
  }

  return full;
}

function takeDelta(line) {
  const trimmed = line.trim();
  if (!trimmed.startsWith('data:')) {
    return '';
  }

  const data = trimmed.slice(5).trim();
  if (!data || data === '[DONE]') {
    return '';
  }

  let json;
  try {
    json = JSON.parse(data);
  } catch {
    return '';
  }

  if (json.error) {
    const message = json.error.message || json.error.code || '模型返回了错误。';
    throw new Error(explainModelError(message));
  }

  return json.choices?.[0]?.delta?.content || '';
}

async function readErrorMessage(response) {
  const fallback = `模型请求失败（${response.status}）`;
  const text = await response.text();
  if (!text) {
    return fallback;
  }

  try {
    const body = JSON.parse(text);
    return explainModelError(body.error?.message || body.message || fallback);
  } catch {
    return explainModelError(text.slice(0, 280));
  }
}

function explainModelError(message) {
  if (message === 'Missing Authentication header' || message === 'No cookie auth credentials found') {
    return '站点还没有配置好模型密钥，请联系维护者。';
  }
  if (message === 'User not found.') {
    return '站点的模型密钥不可用，请联系维护者更新。';
  }
  return message;
}
