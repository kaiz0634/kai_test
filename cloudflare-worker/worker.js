/**
 * Cloudflare Worker Proxy สำหรับ ต้นกล้า AI (Gemini API)
 * ใช้ซ่อน GEMINI_API_KEY ไม่ให้หลุดในโค้ดฝั่งหน้าเว็บ (GitHub / GitHub Pages)
 *
 * วิธีตั้งค่าบน Cloudflare Dashboard:
 * 1. สร้าง Worker ใหม่ แล้ววางโค้ดไฟล์นี้ทั้งหมดลงไป (Deploy)
 * 2. ไปที่ Settings -> Variables and Secrets -> กด Add:
 *    - Type: Secret
 *    - Variable name: GEMINI_API_KEY
 *    - Value: ใส่ Gemini API Key ของคุณ
 * 3. (ไม่บังคับ) เพิ่ม Variable ชื่อ ALLOWED_ORIGIN = https://<ชื่อผู้ใช้>.github.io
 *    เพื่อจำกัดให้เรียกใช้ได้เฉพาะเว็บของคุณ
 * 4. (ไม่บังคับ) เพิ่ม Variable ชื่อ GEMINI_MODEL เพื่อเปลี่ยนชื่อโมเดลได้โดยไม่ต้องแก้โค้ด
 *    (ค่าเริ่มต้น: gemini-2.5-flash และมีโมเดลสำรองอัตโนมัติ)
 */

const DEFAULT_MODEL = 'gemini-2.5-flash';
const FALLBACK_MODELS = [
    'gemini-2.5-flash-lite',
    'gemini-2.0-flash',
    'gemini-3.6-flash',
];
const RETRYABLE_STATUSES = new Set([404, 429, 500, 503]);

function getAllowedOrigin(env) {
    return env.ALLOWED_ORIGIN ? env.ALLOWED_ORIGIN.trim().replace(/\/+$/, '') : '*';
}

function getCorsHeaders(env) {
    const allowedOrigin = getAllowedOrigin(env);

    return {
        'Access-Control-Allow-Origin': allowedOrigin,
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Access-Control-Allow-Headers': 'Content-Type',
        'Access-Control-Max-Age': '86400',
        'Vary': 'Origin',
    };
}

function jsonResponse(data, status, corsHeaders) {
    return new Response(JSON.stringify(data), {
        status,
        headers: {
            'Content-Type': 'application/json; charset=utf-8',
            ...corsHeaders,
        },
    });
}

export default {
    async fetch(request, env) {
        const corsHeaders = getCorsHeaders(env);

        // ตอบกลับ CORS Preflight
        if (request.method === 'OPTIONS') {
            return new Response(null, { status: 204, headers: corsHeaders });
        }

        // อนุญาตเฉพาะ POST
        if (request.method !== 'POST') {
            return jsonResponse(
                { error: { message: 'Method not allowed. Use POST.' } },
                405,
                corsHeaders
            );
        }

        // ตรวจสอบโดเมนต้นทางหากตั้งค่า ALLOWED_ORIGIN ไว้
        const allowedOrigin = getAllowedOrigin(env);
        if (allowedOrigin !== '*') {
            const origin = request.headers.get('Origin');
            if (origin && origin !== allowedOrigin) {
                return jsonResponse(
                    { error: { message: 'Origin not allowed.' } },
                    403,
                    corsHeaders
                );
            }
        }

        if (!env.GEMINI_API_KEY) {
            return jsonResponse(
                { error: { message: 'GEMINI_API_KEY secret is not configured.' } },
                500,
                corsHeaders
            );
        }

        let body;
        try {
            body = await request.json();
        } catch {
            return jsonResponse(
                { error: { message: 'Invalid JSON request body.' } },
                400,
                corsHeaders
            );
        }

        if (!body || !Array.isArray(body.contents) || body.contents.length === 0) {
            return jsonResponse(
                { error: { message: 'Missing or invalid "contents" array.' } },
                400,
                corsHeaders
            );
        }

        const payload = {
            contents: body.contents,
        };
        if (body.systemInstruction) payload.systemInstruction = body.systemInstruction;
        if (body.generationConfig) payload.generationConfig = body.generationConfig;
        if (body.safetySettings) payload.safetySettings = body.safetySettings;

        const preferredModel = (env.GEMINI_MODEL || DEFAULT_MODEL).trim();
        const modelsToTry = [
            preferredModel,
            ...FALLBACK_MODELS.filter(m => m !== preferredModel),
        ];

        let lastStatus = 502;
        let lastResponseText = JSON.stringify({ error: { message: 'Failed to contact Gemini API.' } });

        for (let i = 0; i < modelsToTry.length; i++) {
            const model = modelsToTry[i];
            const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(model)}:generateContent`;

            try {
                const geminiRes = await fetch(geminiUrl, {
                    method: 'POST',
                    headers: {
                        'Content-Type': 'application/json',
                        'x-goog-api-key': env.GEMINI_API_KEY,
                    },
                    body: JSON.stringify(payload),
                });

                const responseText = await geminiRes.text();
                lastStatus = geminiRes.status;
                lastResponseText = responseText;

                if (geminiRes.ok) {
                    return new Response(responseText, {
                        status: geminiRes.status,
                        headers: {
                            'Content-Type': 'application/json; charset=utf-8',
                            'X-Worker-Version': '2',
                            'X-Gemini-Model': model,
                            ...corsHeaders,
                        },
                    });
                }

                // ลองโมเดลสำรองเมื่อโมเดลหลักคิวเต็ม/ไม่พร้อมใช้งาน (503/429/404)
                if (!RETRYABLE_STATUSES.has(geminiRes.status)) {
                    break;
                }
            } catch (err) {
                lastStatus = 502;
                lastResponseText = JSON.stringify({
                    error: { message: err?.message || 'Failed to contact Gemini API.' },
                });
            }
        }

        return new Response(lastResponseText, {
            status: lastStatus,
            headers: {
                'Content-Type': 'application/json; charset=utf-8',
                'X-Worker-Version': '2',
                ...corsHeaders,
            },
        });
    },
};
