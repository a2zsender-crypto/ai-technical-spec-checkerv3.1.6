import express from "express";
import path from "path";
import dotenv from "dotenv";
import fs from "fs";
import { GoogleGenAI, Type } from "@google/genai";
import { createServer as createViteServer } from "vite";

// Ưu tiên nạp .env.local trước, nếu không có sẽ nạp .env mặc định
const envLocalPath = path.resolve(process.cwd(), '.env.local');
if (fs.existsSync(envLocalPath)) {
  dotenv.config({ path: envLocalPath });
}
dotenv.config();

const app = express();
const PORT = 3000;

app.use(express.json({ limit: "50mb" }));

// Helper function to extract JSON array securely from raw local LLM outputs
function extractJSONArray(text: string): string {
  const match = text.match(/\[[\s\S]*\]/);
  if (match) return match[0];
  return text;
}

// Helper function to handle LM Studio (OpenAI compatible API) requests
async function callLMStudio(promptText: string): Promise<string> {
  // ÉP BUỘC tự động sửa lỗi xung đột IPv4/IPv6 nếu file env lưu là 127.0.0.1
  let baseUrl = process.env.LMSTUDIO_BASE_URL || 'http://localhost:1234/v1';
  baseUrl = baseUrl.replace('127.0.0.1', 'localhost');
  
  const apiKey = process.env.LMSTUDIO_API_KEY || 'lm-studio';
  const model = process.env.LMSTUDIO_MODEL || 'local-model';

  const res = await fetch(`${baseUrl}/chat/completions`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${apiKey}`
    },
    body: JSON.stringify({
      model: model,
      messages: [
        { role: 'system', content: 'You are an AI assistant. Always output exact JSON arrays as requested. Do NOT truncate or summarize data.' },
        { role: 'user', content: promptText }
      ],
      temperature: 0.1,
      max_tokens: 8192 // GIẢI QUYẾT LỖI CẮN XÉN: Mở khóa giới hạn độ dài trả về
    })
  });

  if (!res.ok) {
    const errText = await res.text();
    throw new Error(`LM Studio API Error: ${errText}`);
  }

  const data = await res.json();
  const content = data.choices[0].message.content;
  return extractJSONArray(content);
}

// API route first
app.post("/api/check-specs", async (req, res) => {
  try {
    const { requiredSpecs, catalogText } = req.body;

    if (!requiredSpecs || !Array.isArray(requiredSpecs)) {
      return res.status(400).json({ error: "Invalid E-HSMT required specs data." });
    }

    if (!catalogText) {
      return res.status(400).json({ error: "Missing product catalog content for comparison." });
    }

    const provider = process.env.AI_PROVIDER || 'gemini';
    let responseText = "";

    const promptText = `
Bạn là chuyên gia kiểm tra và đánh giá hồ sơ kỹ thuật đấu thầu chuyên nghiệp bằng tiếng Việt.
Hãy đối chiếu thông số yêu cầu của dự án (E-HSMT) với tài liệu Catalogue sản phẩm của nhà thầu.

Dưới đây là nội dung Catalogue sản phẩm:
=== BẮT ĐẦU CATALOGUE ===
${catalogText}
=== KẾT THÚC CATALOGUE ===

Dưới đây là danh sách các thông số yêu cầu kỹ thuật cần đối chiếu:
${JSON.stringify(requiredSpecs, null, 2)}

YÊU CẦU ĐỐI CHIẾU:
1. Duyệt qua từng dòng thông số yêu cầu trong danh sách phía trên.
2. Tra cứu kỹ lưỡng trong Catalogue sản phẩm để tìm thông số tương ứng (chú ý số trang).
3. Ghi kết quả trích xuất cụ thể vào thuộc tính "extractedCatalog". Kết quả trích xuất BẮT BUỘC phải ghi kèm SỐ TRANG cụ thể tìm thấy trong catalogue.
   - Ví dụ: "Tốc độ CPU đạt 2.9GHz, 2.6GHz, 1.9GHz, 8 nhân (Trang 8)" hoặc "Thùng máy mATX front USB & Audio With PSU 550W (Trang 1)"
   - Nếu trong catalogue HOÀN TOÀN KHÔNG đề cập đến thông số này, hãy ghi rõ: "Không có thông tin trong catalogue".
4. Đánh giá mức độ đáp ứng "complianceLevel":
   - "Đáp ứng": Nếu thông số trong catalogue bằng, thỏa mãn đầy đủ hoặc tương đương thông số yêu cầu.
   - "Không đáp ứng": Nếu thông số trong catalogue thấp hơn thông số yêu cầu, hoặc catalogue ghi thiết bị không có, hoặc "Không có thông tin trong catalogue" (đối với những kỹ thuật quan trọng).
   - "Vượt trội": Nếu thông số trong catalogue vượt trội hơn hẳn so với thông số yêu cầu (ví dụ: RAM yêu cầu 16GB tối đa 64GB nhưng catalogue ghi RAM sẳn có hỗ trợ tới 128GB, hoặc hỗ trợ chuẩn bảo mật tốt hơn, hiệu năng cao hơn).
   - "Chưa đánh giá": Nếu không thể đối chiếu do thiếu hoàn toàn thông tin phụ trợ.
5. Viết phần "notes" (Ghi chú) bằng Tiếng Việt giải thích rõ ràng tại sao lại đánh giá như vậy.

Vui lòng trả về kết quả dưới dạng một mảng JSON có định dạng khớp chính xác với cấu trúc dưới đây.
KHÔNG trả về văn bản nào khác ngoài JSON array.
[
  {
    "id": "string",
    "extractedCatalog": "string",
    "complianceLevel": "Đáp ứng" | "Không đáp ứng" | "Vượt trội" | "Chưa đánh giá",
    "notes": "string"
  }
]
`;

    if (provider === 'lmstudio') {
      responseText = await callLMStudio(promptText);
    } else {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "Gemini AI Key is not configured. Please add GEMINI_API_KEY to your environment variables." });
      }
      const ai = new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } });
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: promptText,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            description: "Mảng danh sách kết quả đối chiếu kỹ thuật",
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING, description: "ID tương ứng của dòng thông số đầu vào" },
                extractedCatalog: { type: Type.STRING, description: "Thông số chi tiết trích xuất được từ catalogue kèm số trang cụ thể." },
                complianceLevel: { 
                  type: Type.STRING, 
                  description: "Mức độ đáp ứng của thông số kỹ thuật"
                },
                notes: { type: Type.STRING, description: "Nhận xét lý do chi tiết bằng tiếng Việt" }
              },
              required: ["id", "extractedCatalog", "complianceLevel", "notes"]
            }
          }
        }
      });
      responseText = response.text || "";
    }

    if (!responseText) {
      return res.status(500).json({ error: "AI failed to return any comparison results." });
    }

    try {
      const parsedResults = JSON.parse(responseText.trim());
      return res.json({ success: true, results: parsedResults });
    } catch (parseError) {
      console.error("Parse JSON error:", parseError, "Raw:", responseText);
      return res.status(500).json({ error: "Unable to parse AI response into valid JSON structure.", raw: responseText });
    }

  } catch (error: any) {
    console.error("Route check-specs error:", error);
    return res.status(500).json({ error: error.message || "System error during AI specification check." });
  }
});

// API route to parse raw compliance declaration tables or text into structured rows
app.post("/api/auto-match-catalogs", async (req, res) => {
  try {
    const { products, catalogs } = req.body;

    if (!products || !Array.isArray(products)) {
      return res.status(400).json({ error: "Invalid product list information." });
    }

    if (!catalogs || !Array.isArray(catalogs)) {
      return res.status(400).json({ error: "Invalid catalogs array information." });
    }

    const provider = process.env.AI_PROVIDER || 'gemini';
    let responseText = "";

    const catalogsSummary = catalogs.map(c => ({
      id: c.id,
      name: c.name,
      contentSnippet: c.content ? c.content.slice(0, 1500) : ""
    }));

    const productsSummary = products.map((p: any) => ({
      key: `${p.category || 'Sản phẩm không rõ nhóm'}||${p.model || 'Mã mặc định'}`,
      category: p.category,
      model: p.model
    }));

    const promptText = `
Bạn là một AI chuyên phân loại cấu trúc danh mục thầu và ánh xạ sản phẩm thầu sang tài liệu Catalogue phụ trợ tương ứng.
Dưới đây là danh sách các sản phẩm/hạng mục được bóc tách từ hồ sơ thiết bị dự án:
${JSON.stringify(productsSummary, null, 2)}

Dưới đây là danh sách các Catalogue tài liệu thầu đang có sẵn (kèm tên và đoạn nội dung kỹ thuật ngắn tóm tắt):
${JSON.stringify(catalogsSummary, null, 2)}

NHIỆM VỤ CỦA BẠN:
Hãy tự động khớp nối thông minh (Semantic Auto-Match) để gán cho mỗi hạng mục hàng hóa một danh sách các Catalogue chứa đúng và sát nhất thông số kỹ thuật của chúng, dựa trên sự tương đồng về mã hiệu Model, tên hàng hóa, thương hiệu và các đoạn kỹ thuật phù hợp.

Quy tắc ghép đôi:
- Mỗi hạng mục có thể được ánh xạ tới một hoặc nhiều tài liệu Catalogue.
- Ưu tiên cao nhất cho việc khớp mã hiệu Model xuất hiện trong tên catalogue hoặc nội dung tóm tắt.
- Nếu một catalogue có tên trùng hoàn toàn hoặc chứa mã hiệu Model của sản phẩm, nó BẮT BUỘC cần được kết nối.
- Trả về danh sách ánh xạ rỗng [] nếu không có catalogue nào tương quan phù hợp.

Vui lòng trả về kết quả dưới dạng một mảng JSON khớp chính xác với cấu trúc dưới đây.
KHÔNG trả về văn bản nào khác ngoài JSON array.
[
  {
    "key": "Tên sản phẩm||Model",
    "mappedCatalogIds": ["id_catalogue_1", "id_catalogue_2"]
  }
]
`;

    if (provider === 'lmstudio') {
      responseText = await callLMStudio(promptText);
    } else {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "Gemini AI Key is not configured." });
      }
      const ai = new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } });
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: promptText,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            description: "Mảng danh sách ánh xạ thông minh từ hạng mảng sản phẩm tới catalogue cụ thể",
            items: {
              type: Type.OBJECT,
              properties: {
                key: { type: Type.STRING, description: "Chuỗi key nối ghép dạng 'Tên san pham||Model'" },
                mappedCatalogIds: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "Danh sách các catalog ID tốt nhất của sản phẩm thầu tương ứng"
                }
              },
              required: ["key", "mappedCatalogIds"]
            }
          }
        }
      });
      responseText = response.text || "";
    }

    if (!responseText) {
      return res.status(500).json({ error: "AI failed to return smart matching results." });
    }

    try {
      const parsedResults = JSON.parse(responseText.trim());
      return res.json({ success: true, results: parsedResults });
    } catch (parseError) {
      console.error("Parse auto-match JSON error:", parseError, "Raw:", responseText);
      return res.status(500).json({ error: "Unable to parse smart matching data structure returned by AI.", raw: responseText });
    }

  } catch (err: any) {
    console.error("AutoMatch AI error:", err);
    return res.status(500).json({ error: err.message || "System error during AI catalog auto-matching." });
  }
});

// API route to parse raw compliance declaration tables or text into structured rows
app.post("/api/parse-declaration", async (req, res) => {
  try {
    const { rawText } = req.body;

    if (!rawText || typeof rawText !== "string") {
      return res.status(400).json({ error: "Invalid text document content provided." });
    }

    const provider = process.env.AI_PROVIDER || 'gemini';
    let responseText = "";

    const parsePromptText = `
Bạn là một chuyên gia bóc tách dữ liệu văn bản thô dạng bảng thành dữ liệu có cấu trúc chuẩn xác.
Dữ liệu đầu vào là văn bản bóc tách thô (có thể từ công cụ OCR) của tài liệu "Yêu cầu kỹ thuật E-HSMT & Tuyên bố đáp ứng của nhà thầu". Văn bản này có thể bị lộn xộn, sai chính tả, mất cấu trúc bảng gốc.

NHIỆM VỤ CỦA BẠN:
Hãy phục hồi hoàn hảo cấu trúc bảng, tự động sửa các lỗi chính tả do phần mềm đọc ảnh (OCR) gây ra, và bóc tách thành danh sách các thông số kỹ thuật.

Nội dung thô cần xử lý:
=== BẮT ĐẦU VĂN BẢN THÔ ===
${rawText}
=== KẾT THÚC VĂN BẢN THÔ ===

QUY TẮC TRÍCH XUẤT VÀ XỬ LÝ (BẮT BUỘC TUÂN THỦ NGHIÊM NGẶT):
1. TÍNH KẾ THỪA (Hierarchy): Trong hồ sơ thầu, "Hạng mục sản phẩm" và "Mã sản phẩm" thường chỉ xuất hiện ở một dòng tiêu đề chung. Bạn BẮT BUỘC phải ghi nhớ và tự động điền lặp lại "category" và "model" cho TẤT CẢ các dòng thông số kỹ thuật (specName) nằm bên dưới nó, cho đến khi gặp Hạng mục/Mã sản phẩm mới. Tuyệt đối không được để trống trường category/model ở các dòng thông số.
2. TỰ ĐỘNG HIỆU ĐÍNH (OCR Correction): Nhận diện và tự động sửa các lỗi chính tả phổ biến do quét ảnh gây ra dựa trên ngữ cảnh kỹ thuật (Ví dụ: "1ntel" -> "Intel", "l\\/" -> "W", "R/\\M" -> "RAM").
3. TÁCH CỘT THÔNG MINH: Nếu Tên thông số (specName) và Yêu cầu kỹ thuật (requiredSpec) bị hệ thống bóc tách dính liền vào cùng một cụm văn bản, hãy dùng logic ngữ nghĩa để tách bạch chúng ra.
4. KHÔNG ĐƯỢC LƯỢC BỚT: Tuyệt đối không được phép tóm tắt, cắt xén hay gộp dòng. Phải trích xuất đầy đủ 100% các dòng thông số có trong văn bản thô.

CÁC TRƯỜNG DỮ LIỆU CẦN ĐỊNH NGHĨA TRONG JSON:
- "stt": Số thứ tự (nếu văn bản gốc không có, hãy tự đánh số theo thứ tự logic).
- "category": Tên hạng mục / Tên thiết bị chính (Phải kế thừa cho tất cả dòng con bên dưới).
- "model": Mã hiệu / Ký mã hiệu đề xuất (Phải kế thừa cho tất cả dòng con bên dưới).
- "specName": Tên tiêu chí / Tham số kỹ thuật chi tiết.
- "requiredSpec": Yêu cầu kỹ thuật tối thiểu của E-HSMT.
- "builderSpec": Tuyên bố cấu hình đề xuất chi tiết của nhà thầu. (Nếu không có, điền khoảng trắng "").

Vui lòng trả về kết quả dưới dạng một mảng JSON khớp chính xác với định dạng bên dưới. KHÔNG trả về bất kỳ văn bản nào khác ngoài mảng JSON.
[
  {
    "stt": "string",
    "category": "string",
    "model": "string",
    "specName": "string",
    "requiredSpec": "string",
    "builderSpec": "string"
  }
]
`;

    if (provider === 'lmstudio') {
      responseText = await callLMStudio(parsePromptText);
    } else {
      const apiKey = process.env.GEMINI_API_KEY;
      if (!apiKey) {
        return res.status(500).json({ error: "Gemini AI Key is not configured." });
      }
      const ai = new GoogleGenAI({ apiKey, httpOptions: { headers: { 'User-Agent': 'aistudio-build' } } });
      const response = await ai.models.generateContent({
        model: "gemini-3.5-flash",
        contents: parsePromptText,
        config: {
          responseMimeType: "application/json",
          responseSchema: {
            type: Type.ARRAY,
            description: "Danh sách các dòng thông số kỹ thuật đã được phục hồi và bóc tách",
            items: {
              type: Type.OBJECT,
              properties: {
                stt: { type: Type.STRING, description: "STT" },
                category: { type: Type.STRING, description: "Tên hàng hoá / Hạng mục lớn (Kế thừa)" },
                model: { type: Type.STRING, description: "Mã sản phẩm / Model (Kế thừa)" },
                specName: { type: Type.STRING, description: "Tên tiêu chí kỹ thuật" },
                requiredSpec: { type: Type.STRING, description: "Yêu cầu kỹ thuật trong HSMT" },
                builderSpec: { type: Type.STRING, description: "Tuyên bố cấu hình của nhà thầu" }
              },
              required: ["stt", "category", "model", "specName", "requiredSpec", "builderSpec"]
            }
          }
        }
      });
      responseText = response.text || "";
    }

    if (!responseText) {
      return res.status(500).json({ error: "AI failed to return extracted table data." });
    }

    try {
      const parsedResults = JSON.parse(responseText.trim());
      return res.json({ success: true, results: parsedResults });
    } catch (parseError) {
      console.error("Parse extracted declaration JSON error:", parseError, "Raw:", responseText);
      return res.status(500).json({ error: "Unable to parse the extracted data array.", raw: responseText });
    }
  } catch (error: any) {
    console.error("Parse declaration error:", error);
    return res.status(500).json({ error: error.message || "System error during AI text extraction." });
  }
});

// API: Hybrid Vision OCR (Tesseract Draft + Vision AI Correction)
app.post("/api/vision-ocr", async (req, res) => {
  try {
    const { imageBase64, draftText } = req.body;

    if (!imageBase64) {
      return res.status(400).json({ error: "Missing image data." });
    }

    let baseUrl = process.env.LMSTUDIO_BASE_URL || 'http://localhost:1234/v1';
    baseUrl = baseUrl.replace('127.0.0.1', 'localhost'); // Sửa lỗi kẹt mạng
    const apiKey = process.env.LMSTUDIO_API_KEY || 'lm-studio';
    const model = process.env.LMSTUDIO_MODEL || 'local-model';
	const prompt = `
Bạn là một chuyên gia nhận dạng và khôi phục tài liệu kỹ thuật.
Tôi có một trang Catalogue sản phẩm dạng ảnh (được đính kèm). 
Dưới đây là bản nháp bóc tách chữ (OCR) bằng công cụ truyền thống bị lỗi format và sai chính tả:

=== BẢN NHÁP TESSERACT OCR ===
${draftText}
=== KẾT THÚC BẢN NHÁP ===

NHIỆM VỤ CỦA BẠN:
1. Hãy nhìn vào bức ảnh gốc.
2. Dùng bản nháp trên làm cơ sở, hãy khôi phục 100% các đoạn bị thiếu và sửa lại các từ bị nhận diện sai.
3. QUAN TRỌNG NHẤT: Nếu trong ảnh có Bảng biểu thông số kỹ thuật (Table), hãy cấu trúc lại bảng đó bằng định dạng Markdown gọn gàng.
4. Chỉ trả về nội dung văn bản đã được làm sạch và định dạng lại, KHÔNG giải thích gì thêm.
`;

    // Gọi theo chuẩn OpenAI Vision API đã tối ưu
    const response = await fetch(`${baseUrl}/chat/completions`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: model,
        messages: [
          { role: "system", content: "You are an expert AI vision assistant. Extract text and format tables neatly." }, // Thêm System Role bắt buộc cho Vision Qwen
          {
            role: "user",
            content: [
              { type: "text", text: prompt },
              { type: "image_url", image_url: { url: imageBase64 } }
            ]
          }
        ],
        temperature: 0.1,
        max_tokens: 4000 // Chống cắt xén cho model hình ảnh
      })
    });

    if (!response.ok) {
      const errText = await response.text();
      throw new Error(`LM Studio Vision Error: ${errText}`);
    }

    const data = await response.json();
    const cleanText = data.choices[0].message.content;
    
    return res.json({ success: true, text: cleanText });

  } catch (error: any) {
    console.error("Vision OCR Error:", error);
    return res.status(500).json({ error: error.message || "Lỗi khi gọi Vision AI." });
  }
});

// Setup dev and production environment
async function setupServer() {
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`[Vite+Express] Server is running on http://0.0.0.0:${PORT}`);
  });
}

setupServer();