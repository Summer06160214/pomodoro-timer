const PROXY_URL = 'http://localhost:8766/';

function buildRequestConfig(providerKey, apiKey) {
  const provider = AI_PROVIDERS[providerKey];
  const useProxy = window.USE_PROXY !== false;

  if (useProxy) {
    const headers = { ...provider.headers(apiKey) };
    headers['X-Target-Url'] = provider.endpoint;
    return { url: PROXY_URL, headers };
  }

  return { url: provider.endpoint, headers: provider.headers(apiKey) };
}

function isAnthropicFormat(providerKey) {
  return providerKey === 'anthropic' || providerKey === 'kimi-for-coding';
}

function buildAnthropicBody(model, maxTokens, messages, providerKey) {
  const body = {
    model,
    max_tokens: maxTokens,
    messages
  };
  return body;
}

async function testConnection(providerKey, apiKey, model) {
  const provider = AI_PROVIDERS[providerKey];
  if (!provider) throw new Error('Unknown provider');

  const testMessage = 'Say "Connection successful" and nothing else.';
  const { url, headers } = buildRequestConfig(providerKey, apiKey);

  if (isAnthropicFormat(providerKey)) {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(buildAnthropicBody(
        model || provider.model,
        10,
        [{ role: 'user', content: testMessage }],
        providerKey
      ))
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error?.message || `HTTP ${res.status}`);
    }
    return true;
  }

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: model || provider.model,
      messages: [{ role: 'user', content: testMessage }],
      max_tokens: 10
    })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.error?.message || `HTTP ${res.status}`);
  }
  return true;
}

async function analyzeSingleQuestion(providerKey, apiKey, model, questionData) {
  const provider = AI_PROVIDERS[providerKey];
  const prompt = `${SINGLE_QUESTION_PROMPT}

Question: ${questionData.question}
Student's Answer: ${questionData.studentAnswer}
Correct Answer: ${questionData.correctAnswer}`;
  const { url, headers } = buildRequestConfig(providerKey, apiKey);

  if (isAnthropicFormat(providerKey)) {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(buildAnthropicBody(
        model || provider.model,
        1500,
        [{ role: 'user', content: prompt }],
        providerKey
      ))
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return parseJSONResponse(extractAnthropicText(data));
  }

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: model || provider.model,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 1500
    })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return parseJSONResponse(extractOpenAIText(data));
}

async function analyzeOverall(providerKey, apiKey, model, singleAnalyses) {
  const provider = AI_PROVIDERS[providerKey];
  const prompt = `${OVERALL_ANALYSIS_PROMPT}

Individual Question Analyses:
${JSON.stringify(singleAnalyses, null, 2)}`;
  const { url, headers } = buildRequestConfig(providerKey, apiKey);

  if (isAnthropicFormat(providerKey)) {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(buildAnthropicBody(
        model || provider.model,
        2500,
        [{ role: 'user', content: prompt }],
        providerKey
      ))
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return parseJSONResponse(extractAnthropicText(data));
  }

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: model || provider.model,
      messages: [{ role: 'user', content: prompt }],
      max_tokens: 2500
    })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return parseJSONResponse(extractOpenAIText(data));
}

const IMAGE_OCR_PROMPT = `You are an expert at reading chemistry exam papers from images. Your job is to accurately transcribe text from the image.

Look at the provided image carefully and extract the following:
1. The full question text (including any chemical formulas, equations, diagrams described in text)
2. The student's answer (what they wrote/marked)
3. The correct answer (if visible/marked on the paper)

Return ONLY a JSON object with these exact fields:
{
  "question": "The complete question text transcribed from the image",
  "student_answer": "The student's answer as written in the image",
  "correct_answer": "The correct answer if visible in the image, otherwise 'Not visible'"
}

Rules:
- Transcribe chemical formulas accurately (e.g., H2O, CO2, NaCl)
- Preserve subscripts and superscripts using plain text (e.g., H_2O, x^2)
- If multiple questions appear in one image, extract ONLY the main/first question
- If any part is illegible, use 'Illegible' for that field
- Return ONLY valid JSON, no markdown, no explanations`;

async function extractQuestionFromImage(providerKey, apiKey, model, base64Image, mimeType) {
  const provider = AI_PROVIDERS[providerKey];
  const imageUrl = `data:${mimeType};base64,${base64Image}`;
  const { url, headers } = buildRequestConfig(providerKey, apiKey);

  const messages = [{
    role: 'user',
    content: [
      { type: 'text', text: IMAGE_OCR_PROMPT },
      { type: 'image_url', image_url: { url: imageUrl } }
    ]
  }];

  if (isAnthropicFormat(providerKey)) {
    const res = await fetch(url, {
      method: 'POST',
      headers,
      body: JSON.stringify(buildAnthropicBody(
        model || provider.model,
        2000,
        [{
          role: 'user',
          content: [
            { type: 'text', text: IMAGE_OCR_PROMPT },
            { type: 'image', source: { type: 'base64', media_type: mimeType, data: base64Image } }
          ]
        }],
        providerKey
      ))
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return parseJSONResponse(extractAnthropicText(data));
  }

  const res = await fetch(url, {
    method: 'POST',
    headers,
    body: JSON.stringify({
      model: model || provider.model,
      messages: messages,
      max_tokens: 2000
    })
  });
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  const data = await res.json();
  return parseJSONResponse(extractOpenAIText(data));
}

function parseJSONResponse(text) {
  if (!text || typeof text !== 'string') {
    throw new Error('Empty or invalid response from AI API');
  }
  text = text.trim();

  const codeBlockMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
  if (codeBlockMatch) {
    text = codeBlockMatch[1].trim();
  }

  text = text.replace(/^[^{]*/, '');
  text = text.replace(/[^}]*$/, '');

  try {
    return JSON.parse(text);
  } catch (e) {
    try {
      text = text.replace(/\n/g, ' ').replace(/\s+/g, ' ');
      return JSON.parse(text);
    } catch (e2) {
      throw new Error('Failed to parse AI response as JSON: ' + text.substring(0, 200));
    }
  }
}

function extractAnthropicText(data) {
  if (data.error) {
    throw new Error(data.error.message || JSON.stringify(data.error));
  }
  if (!data.content || !Array.isArray(data.content) || data.content.length === 0) {
    throw new Error('Unexpected API response: missing content array. Response: ' + JSON.stringify(data).substring(0, 300));
  }
  // Kimi For Coding returns thinking blocks first, then text blocks
  const textBlock = data.content.find(b => b.type === 'text' || b.text);
  if (!textBlock || !textBlock.text) {
    throw new Error('Unexpected API response: no text block found. Response: ' + JSON.stringify(data).substring(0, 300));
  }
  return textBlock.text;
}

function extractOpenAIText(data) {
  if (data.error) {
    throw new Error(data.error.message || JSON.stringify(data.error));
  }
  if (!data.choices || !Array.isArray(data.choices) || data.choices.length === 0) {
    throw new Error('Unexpected API response: missing choices array. Response: ' + JSON.stringify(data).substring(0, 300));
  }
  const choice = data.choices[0];
  if (!choice.message || !choice.message.content) {
    throw new Error('Unexpected API response: choice has no message content. Response: ' + JSON.stringify(data).substring(0, 300));
  }
  return choice.message.content;
}
