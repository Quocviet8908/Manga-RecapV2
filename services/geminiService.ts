import { GoogleGenAI, Type } from "@google/genai";
import { PageAnalysis, ScriptResultData, PanelData, ModelId, Character } from "../types";

// Initialize AI client with a provided key
const getAI = (apiKey: string) => new GoogleGenAI({ apiKey });

// Helper function for delay
const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

// Wrapper to retry API calls on Rate Limit (429) errors
const runWithRetry = async <T>(
  operation: () => Promise<T>,
  retries = 3, // Reduced default retries but increased delay to be more effective
  delay = 5000
): Promise<T> => {
  try {
    return await operation();
  } catch (error: any) {
    // Check for various structures of 429/Resource Exhausted errors
    const isRateLimit =
      error?.status === 429 ||
      error?.code === 429 ||
      error?.error?.code === 429 ||
      error?.error?.status === "RESOURCE_EXHAUSTED" ||
      error?.message?.includes("429") ||
      error?.message?.includes("RESOURCE_EXHAUSTED") ||
      error?.status === "RESOURCE_EXHAUSTED" ||
      JSON.stringify(error).includes("RESOURCE_EXHAUSTED");

    if (isRateLimit && retries > 0) {
      console.warn(
        `Rate limit hit. Retrying in ${delay / 1000}s... (${retries} attempts left)`
      );
      await sleep(delay);
      return runWithRetry(operation, retries - 1, delay * 2); // Exponential backoff
    }
    throw error;
  }
};

// Analyze a single manga page to extract panels and info
export const analyzeMangaPage = async (base64Image: string, modelId: ModelId, apiKey: string): Promise<{ panels: PanelData[], pageCommentary: string, detectedCharacters: Character[] }> => {
  const ai = getAI(apiKey);

  const performAnalysis = async () => {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: {
        parts: [
          {
            inlineData: {
              mimeType: "image/jpeg", // Assuming JPEG/PNG, API handles generic image types well
              data: base64Image,
            },
          },
          {
            text: `Phân tích trang Manga này để chuẩn bị viết kịch bản Recap.

            BƯỚC 1: NHẬN DIỆN NHÂN VẬT (CHARACTER MAPPING)
            - Xác định tất cả các nhân vật xuất hiện trong trang.
            - Gán cho họ một "Tên tạm thời" (Draft Name) dựa trên đặc điểm ngoại hình hoặc vai trò.
            - **QUAN TRỌNG - GIỚI TÍNH**: Dựa vào tên gọi (VD: "Nam chính" -> Nam, "Cô gái" -> Nữ) và ngoại hình để xác định giới tính.
            - **ĐẠI TỪ NHÂN XƯNG**: Từ giới tính xác định được, hãy dùng đại từ phù hợp trong phần mô tả và dịch thuật (Nam -> Anh ấy, Cậu, Hắn / Nữ -> Cô ấy, Nàng).

            BƯỚC 2: PHÂN TÍCH KHUNG TRANH (PANEL ANALYSIS)
            - **THỨ TỰ ĐỌC**: Quét các khung tranh theo chuẩn Manga Nhật Bản: **Từ PHẢI sang TRÁI, Từ TRÊN xuống DƯỚI**. Đánh số panelIndex theo đúng thứ tự này.
            - **MÔ TẢ (Visual)**: Khi mô tả hành động, BẮT BUỘC sử dụng "Tên tạm thời" đã xác định ở Bước 1. Dùng đúng đại từ nhân xưng (Anh/Cô).
            - **NGƯỜI NÓI (Speaker)**: Kiểm tra kỹ đuôi bong bóng thoại để xác định chính xác ai đang nói. Gán field 'speaker' bằng "Tên tạm thời".
            - **DỊCH THUẬT**: Trích xuất text trong bóng thoại và dịch sang Tiếng Việt tự nhiên, sử dụng đại từ nhân xưng phù hợp với nhân vật.

            BƯỚC 3: TỔNG HỢP
            - Viết tóm tắt nội dung chính của cả trang truyện (pageCommentary).

            Trả về JSON.`,
          },
        ],
      },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            pageCommentary: { type: Type.STRING },
            detectedCharacters: { 
                type: Type.ARRAY, 
                items: { 
                    type: Type.OBJECT,
                    properties: {
                        id: { type: Type.STRING },
                        name: { type: Type.STRING, description: "Draft Name (e.g. 'Nam chính tóc đen', 'Giáo viên')" },
                        description: { type: Type.STRING, description: "Visual traits" },
                        role: { type: Type.STRING },
                        gender: { type: Type.STRING, enum: ["Male", "Female", "Unknown"], description: "Inferred gender based on name/looks" }
                    },
                    required: ["id", "name", "description", "gender"]
                },
                description: "List of unique characters identified in this page" 
            },
            panels: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  panelIndex: { type: Type.INTEGER },
                  extractedText: { type: Type.STRING },
                  translatedText: { type: Type.STRING },
                  speaker: { type: Type.STRING, description: "Use the Draft Name from detectedCharacters" },
                  visualDescription: { type: Type.STRING, description: "Describe action using Draft Names and correct pronouns" },
                },
                required: ["panelIndex", "extractedText", "translatedText", "visualDescription", "speaker"],
              },
            },
          },
          required: ["pageCommentary", "panels", "detectedCharacters"],
        },
      },
    });

    const result = JSON.parse(response.text || "{}");
    return {
        panels: result.panels || [],
        pageCommentary: result.pageCommentary || "",
        detectedCharacters: result.detectedCharacters || []
    };
  };

  try {
    return await runWithRetry(performAnalysis);
  } catch (error) {
    console.error("Error analyzing page after retries:", error);
    throw error; // Propagate error so App.tsx marks it as 'error'
  }
};

// Generate the final cohesive script based on selected pages
export const generateRecapScript = async (pages: PageAnalysis[], modelId: ModelId, apiKey: string): Promise<ScriptResultData[]> => {
  const ai = getAI(apiKey);

  const performGeneration = async () => {
    // Prepare the context for the model
    const storyContext = pages.map(p => ({
      pageId: p.id,
      fileName: p.fileName,
      characters: p.detectedCharacters, // Pass structured characters
      pageCommentary: p.pageCommentary, 
      panels: p.panels
    }));

    const prompt = `
      Bạn là một biên kịch chuyên nghiệp chuyên viết kịch bản "Manga/Manhwa Recap" cho Video Youtube.
      
      Dữ liệu đầu vào: Danh sách các trang truyện (Pages) kèm theo thông tin nhân vật (Characters) và nội dung chi tiết (Panels).

      QUY TRÌNH XỬ LÝ NHÂN VẬT (Global Character Consistency):
      1. **Thống nhất tên gọi**: Dựa vào danh sách 'characters' của từng trang, hãy tạo một bản đồ nhân vật thống nhất.
      2. **SỬ DỤNG TÊN CHÍNH THỨC**: Nếu nhân vật có 'customName', BẮT BUỘC dùng tên đó.
      3. **Đại từ nhân xưng**: Dựa vào giới tính (gender) trong dữ liệu nhân vật hoặc tên gọi (Nam chính -> Anh, Nữ chính -> Cô) để sử dụng đại từ nhân xưng nhất quán.
      4. **Tránh nhầm lẫn**: Khi viết lời thoại gián tiếp, hãy chắc chắn gán đúng hành động cho đúng nhân vật.

      PHONG CÁCH VIẾT KỊCH BẢN (Narrative Style):
      - Kể chuyện ở ngôi thứ 3, như một người quan sát đang tường thuật lại diễn biến đầy cảm xúc.
      - **Tường thuật lời thoại**: Thay vì trích dẫn trực tiếp (Hắn nói: "..."), hãy chuyển sang gián tiếp (Hắn tuyên bố rằng..., Cô ấy nghẹn ngào thốt lên...).
      - **Kết nối mạch lạc**: Dùng các từ nối (Ngay lúc đó, Trong khi đó, Tuy nhiên) để tạo sự liền mạch giữa các trang.
      - Kết hợp suy nghĩ nội tâm của nhân vật vào dòng kể.
      - KHÔNG mô tả kỹ thuật (khung tranh, hình ảnh). Tập trung vào cốt truyện.

      NHIỆM VỤ:
      Với MỖI trang (Page), hãy viết **MỘT đoạn văn kể chuyện** duy nhất (khoảng 1-3 câu), gộp nội dung của tất cả các panel trong trang đó.

      Dữ liệu JSON đầu vào:
      ${JSON.stringify(storyContext)}

      Trả về JSON:
    `;

    const response = await ai.models.generateContent({
      model: modelId,
      contents: prompt,
      config: {
        responseMimeType: "application/json",
        responseSchema: {
            type: Type.OBJECT,
            properties: {
                results: {
                    type: Type.ARRAY,
                    items: {
                        type: Type.OBJECT,
                        properties: {
                            pageId: { type: Type.STRING },
                            script: { type: Type.STRING }
                        },
                        required: ["pageId", "script"]
                    }
                }
            }
        }
      },
    });

    const result = JSON.parse(response.text || "{}");
    return result.results || [];
  };

  return runWithRetry(performGeneration);
};
