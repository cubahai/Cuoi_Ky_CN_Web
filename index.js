import 'dotenv/config';
import { GoogleGenAI } from '@google/genai';

// Khởi tạo client (SDK sẽ tự động đọc biến GEMINI_API_KEY trong file .env)
const ai = new GoogleGenAI();

async function main() {
  try {
    console.log('Đang gửi yêu cầu tới Gemini...');
    
    const response = await ai.models.generateContent({
      model: 'gemini-3.8-flash',
      contents: 'Xin chào! Hãy giới thiệu ngắn gọn về bạn trong 2 câu.',
    });

    console.log('\nPhản hồi từ Gemini:');
    console.log(response.text);
  } catch (error) {
    console.error('Lỗi khi gọi API:', error);
  }
}

main();
