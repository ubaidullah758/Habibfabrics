const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers":
    "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const GEMINI_MODEL = "gemini-3.5-flash-lite";

type TemplateField = {
  key: string;
  label: string;
  urduScript?: string;
};

type Template = {
  name: string;
  fields: TemplateField[];
};

const responseSchema = {
  type: "object",
  properties: {
    entry: {
      type: "object",
      properties: {
        pageIndex: {
          type: "integer",
        },
        customer: {
          type: "object",
          properties: {
            name: { type: "string" },
            mobile: { type: "string" },
            email: { type: "string" },
            address: { type: "string" },
            city: { type: "string" },
            gender: { type: "string" },
          },
          required: [
            "name",
            "mobile",
            "email",
            "address",
            "city",
            "gender",
          ],
        },
        garmentType: {
          type: "string",
        },
        unit: {
          type: "string",
          enum: ["Inches", "CM"],
        },
        matchedMeasurements: {
          type: "array",
          items: {
            type: "object",
            properties: {
              key: { type: "string" },
              value: { type: "string" },
            },
            required: ["key", "value"],
          },
        },
        unmatchedMeasurements: {
          type: "array",
          items: {
            type: "object",
            properties: {
              label: { type: "string" },
              value: { type: "string" },
            },
            required: ["label", "value"],
          },
        },
        notes: {
          type: "string",
        },
        confidence: {
          type: "number",
        },
        reviewFlags: {
          type: "array",
          items: {
            type: "string",
          },
        },
      },
      required: [
        "pageIndex",
        "customer",
        "garmentType",
        "unit",
        "matchedMeasurements",
        "unmatchedMeasurements",
        "notes",
        "confidence",
        "reviewFlags",
      ],
    },
  },
  required: ["entry"],
};

function jsonResponse(body: unknown, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: {
      ...corsHeaders,
      "Content-Type": "application/json",
    },
  });
}

function parseImageDataUrl(dataUrl: string) {
  const match = dataUrl.match(
    /^data:(image\/[a-zA-Z0-9.+-]+);base64,(.+)$/s,
  );

  if (!match) {
    throw new Error("Invalid image data format.");
  }

  return {
    mimeType: match[1],
    base64: match[2],
  };
}

function cleanEntry(entry: any, pageIndex: number) {
  const customer = entry?.customer || {};

  const matchedValues: Record<string, string> = {};

  if (Array.isArray(entry?.matchedMeasurements)) {
    for (const item of entry.matchedMeasurements) {
      const key = String(item?.key || "").trim();
      const value = String(item?.value || "").trim();

      if (key && value) {
        matchedValues[key] = value;
      }
    }
  }

  const unmatchedMeasurements = Array.isArray(
    entry?.unmatchedMeasurements,
  )
    ? entry.unmatchedMeasurements
        .map((item: any) => ({
          label: String(item?.label || "").trim(),
          value: String(item?.value || "").trim(),
        }))
        .filter((item: any) => item.label || item.value)
    : [];

  const confidenceNumber = Number(entry?.confidence ?? 0);

  return {
    pageIndex: Number.isFinite(Number(entry?.pageIndex))
      ? Number(entry.pageIndex)
      : pageIndex,

    customer: {
      name: String(customer.name || "").trim(),
      mobile: String(customer.mobile || "").trim(),
      email: String(customer.email || "").trim(),
      address: String(customer.address || "").trim(),
      city: String(customer.city || "").trim(),
      gender: String(customer.gender || "").trim(),
    },

    garmentType: String(
      entry?.garmentType || "Shalwar Kameez",
    ).trim(),

    unit: entry?.unit === "CM" ? "CM" : "Inches",

    matchedValues,

    unmatchedMeasurements,

    notes: String(entry?.notes || "").trim(),

    confidence: Math.max(
      0,
      Math.min(
        1,
        Number.isFinite(confidenceNumber) ? confidenceNumber : 0,
      ),
    ),

    reviewFlags: Array.isArray(entry?.reviewFlags)
      ? entry.reviewFlags
          .map((x: unknown) => String(x).trim())
          .filter(Boolean)
      : [],
  };
}

function buildPrompt(
  pageIndex: number,
  templates: Template[],
) {
  return `
You are an expert tailoring-register data extraction assistant.

You are given ONE photographed page from an old tailor/customer measurement register.

Your task is to carefully read the handwritten or printed information visible in this image and convert it into structured data.

IMPORTANT RULES:

1. DO NOT invent information.
2. If a customer's name is unclear, return an empty string and add a review flag.
3. If a mobile number is unclear, return an empty string and add a review flag.
4. Do not guess missing measurement values.
5. Preserve numbers exactly as visible whenever possible.
6. Preserve Urdu names/text as Urdu when visible. Do not translate them unnecessarily.
7. Read both Urdu and English handwriting.
8. Identify the most appropriate garment type from the supplied garment templates.
9. Only put a measurement into matchedMeasurements when it clearly corresponds to one of the supplied template field keys.
10. If a visible measurement cannot confidently be matched to a template field, put it into unmatchedMeasurements.
11. Keep the original measurement value as written. Do not convert Inches to CM or CM to Inches.
12. Determine whether the page uses Inches or CM. If it cannot be determined, use Inches and add a review flag.
13. confidence must be between 0 and 1.
14. reviewFlags should mention important uncertainty, for example:
    - "Customer name unclear"
    - "Mobile number unclear"
    - "Measurement handwriting unclear"
    - "Garment type uncertain"
    - "Unit uncertain"
15. Do not create fake email, address, city, gender, or measurements.
16. This image represents page ${pageIndex + 1}.
17. Extract the main customer/measurement entry visible on this page.

AVAILABLE GARMENT TEMPLATES:

${JSON.stringify(templates, null, 2)}

For matchedMeasurements, use the exact template field "key".

Return ONLY the requested JSON structure.
`;
}

async function callGemini(
  apiKey: string,
  imageDataUrl: string,
  pageIndex: number,
  templates: Template[],
) {
  const { mimeType, base64 } = parseImageDataUrl(imageDataUrl);

  const prompt = buildPrompt(pageIndex, templates);

  const response = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/${GEMINI_MODEL}:generateContent`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "x-goog-api-key": apiKey,
      },
      body: JSON.stringify({
        contents: [
          {
            parts: [
              {
                inline_data: {
                  mime_type: mimeType,
                  data: base64,
                },
              },
              {
                text: prompt,
              },
            ],
          },
        ],

        generationConfig: {
          responseMimeType: "application/json",
          responseSchema,
        },
      }),
    },
  );

  if (!response.ok) {
    const errorText = await response.text();

    throw new Error(
      `Gemini API error (${response.status}): ${errorText.slice(0, 1000)}`,
    );
  }

  const result = await response.json();

  const text = result?.candidates?.[0]?.content?.parts
    ?.map((part: any) => part?.text || "")
    .join("")
    .trim();

  if (!text) {
    throw new Error("Gemini returned an empty response.");
  }

  let parsed: any;

  try {
    parsed = JSON.parse(text);
  } catch {
    throw new Error(
      `Gemini returned invalid JSON: ${text.slice(0, 1000)}`,
    );
  }

  return cleanEntry(parsed?.entry || {}, pageIndex);
}

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", {
      headers: corsHeaders,
    });
  }

  if (req.method !== "POST") {
    return jsonResponse(
      {
        error: "Only POST requests are allowed.",
      },
      405,
    );
  }

  try {
    const apiKey = Deno.env.get("GEMINI_API_KEY");

    if (!apiKey) {
      return jsonResponse(
        {
          error:
            "GEMINI_API_KEY is not configured in Supabase Edge Function secrets.",
        },
        500,
      );
    }

    const payload = await req.json();

    const images = Array.isArray(payload?.images)
      ? payload.images
      : [];

    const templates: Template[] = Array.isArray(payload?.templates)
      ? payload.templates
      : [];

    if (!images.length) {
      return jsonResponse(
        {
          error: "No register images were provided.",
        },
        400,
      );
    }

    if (!templates.length) {
      return jsonResponse(
        {
          error: "No garment templates were provided.",
        },
        400,
      );
    }

    if (images.length > 30) {
      return jsonResponse(
        {
          error: "Maximum 30 images can be processed at once.",
        },
        400,
      );
    }

    const entries = [];

    /*
     * Process images one-by-one.
     *
     * This is intentional because 30 register images can become
     * a very large Gemini request. Processing each page separately
     * is more reliable and lets us preserve the page index.
     */
    for (let i = 0; i < images.length; i++) {
      const image = String(images[i] || "").trim();

      if (!image) {
        entries.push(
          cleanEntry(
            {
              customer: {},
              garmentType: "Shalwar Kameez",
              unit: "Inches",
              matchedMeasurements: [],
              unmatchedMeasurements: [],
              notes: "",
              confidence: 0,
              reviewFlags: ["Image data missing"],
            },
            i,
          ),
        );

        continue;
      }

      try {
        const entry = await callGemini(
          apiKey,
          image,
          i,
          templates,
        );

        entries.push(entry);
      } catch (pageError) {
        entries.push(
          cleanEntry(
            {
              customer: {},
              garmentType: "Shalwar Kameez",
              unit: "Inches",
              matchedMeasurements: [],
              unmatchedMeasurements: [],
              notes: "",
              confidence: 0,
              reviewFlags: [
                `AI extraction failed for page ${i + 1}`,
                pageError instanceof Error
                  ? pageError.message
                  : "Unknown extraction error",
              ],
            },
            i,
          ),
        );
      }
    }

    return jsonResponse({
      entries,
    });
  } catch (error) {
    console.error("smart-register-import error:", error);

    return jsonResponse(
      {
        error:
          error instanceof Error
            ? error.message
            : "Smart Register Import failed.",
      },
      500,
    );
  }
});