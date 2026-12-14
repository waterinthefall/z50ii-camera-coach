import type { ImageAnalysisMetrics, VisionApiSettings, Z50IIRecommendation } from '../types/camera';
import { compressImageDataUrl } from './imageAnalyzer';

export interface VisionAiEnhancement {
  summary: string;
  extraTips: string[];
}

export async function enhanceWithVisionAi(
  imageSrc: string,
  metrics: ImageAnalysisMetrics,
  rec: Z50IIRecommendation,
  settings: VisionApiSettings
): Promise<VisionAiEnhancement> {
  if (!settings.enabled || !settings.apiKey.trim()) {
    throw new Error('未配置 Vision AI API Key');
  }

  const jpegDataUrl = await compressImageDataUrl(imageSrc, 768, 0.76);
  const prompt = `你是一位专业尼康 Z50 II 摄影导师。用户刚刚用手机在现场拍了一张踩点参考图，准备拿出尼康 Z50 II（搭配 ${rec.lens.name}）在这个机位正式拍摄。
本地图像分析结果：场景=${rec.sceneLabelZh}，光线=${metrics.lightingLabelZh}（约 EV ${metrics.estimatedEv}），建议模式=${rec.mode}，焦距=${rec.focalLengthMm}mm（等效${rec.equivFocalLengthMm}mm），光圈=f/${rec.aperture}，快门=${rec.shutterLabel}，ISO=${rec.iso}。

请观察这张现场照片的具体物体、前景、杂物和光影方向，用简体中文严格输出 JSON（不要 markdown 代码块）：
{
  "summary": "一句话点评这个现场最出片的亮点以及核心构图思路（45字以内）",
  "extraTips": [
    "具体机位/避开杂物建议1（指出照片里具体元素）",
    "具体光影或人物/主体引导建议2",
    "针对尼康 Z50 II 拍摄此场景的进阶小技巧3"
  ]
}`;

  if (settings.provider === 'gemini') {
    const base64 = jpegDataUrl.split(',')[1];
    const model = settings.model.trim() || 'gemini-2.0-flash';
    const endpoint = `${(settings.baseUrl || 'https://generativelanguage.googleapis.com').replace(/\/$/, '')}/v1beta/models/${encodeURIComponent(model)}:generateContent?key=${encodeURIComponent(settings.apiKey.trim())}`;

    const res = await fetch(endpoint, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              { text: prompt },
              { inline_data: { mime_type: 'image/jpeg', data: base64 } },
            ],
          },
        ],
      }),
    });
    if (!res.ok) throw new Error(`Gemini API 请求失败 (${res.status})`);
    const json = await res.json();
    const text: string = json?.candidates?.[0]?.content?.parts?.[0]?.text || '';
    return parseAiJson(text);
  }

  // OpenAI-compatible Vision API (OpenAI / Qwen-VL / DeepSeek / OpenRouter / SiliconFlow)
  const baseUrl = (settings.baseUrl || 'https://api.openai.com/v1').replace(/\/$/, '');
  const endpoint = baseUrl.endsWith('/chat/completions') ? baseUrl : `${baseUrl}/chat/completions`;
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      Authorization: `Bearer ${settings.apiKey.trim()}`,
    },
    body: JSON.stringify({
      model: settings.model.trim() || 'gpt-4o-mini',
      temperature: 0.4,
      messages: [
        {
          role: 'user',
          content: [
            { type: 'text', text: prompt },
            { type: 'image_url', image_url: { url: jpegDataUrl } },
          ],
        },
      ],
    }),
  });
  if (!res.ok) throw new Error(`Vision API 请求失败 (${res.status})`);
  const json = await res.json();
  const text: string = json?.choices?.[0]?.message?.content || '';
  return parseAiJson(text);
}

function parseAiJson(raw: string): VisionAiEnhancement {
  const cleaned = raw.replace(/```json\s*/gi, '').replace(/```/g, '').trim();
  const start = cleaned.indexOf('{');
  const end = cleaned.lastIndexOf('}');
  if (start >= 0 && end > start) {
    try {
      const parsed = JSON.parse(cleaned.slice(start, end + 1));
      return {
        summary: String(parsed.summary || '').trim(),
        extraTips: Array.isArray(parsed.extraTips)
          ? parsed.extraTips.map((x: unknown) => String(x)).filter(Boolean).slice(0, 4)
          : [],
      };
    } catch {
      // fall through
    }
  }
  return {
    summary: cleaned.slice(0, 100) || 'AI 视觉分析完成',
    extraTips: [],
  };
}
