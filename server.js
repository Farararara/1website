const express = require('express');
const cors = require('cors');
const OpenAI = require('openai');

const app = express();
app.use(cors());
app.use(express.json());

// Initialize OpenAI client with ModelScope config
const client = new OpenAI({
    baseURL: 'https://api-inference.modelscope.cn/v1',
    apiKey: 'ms-51b57b05-b704-460e-bc81-4e021f282883', // ModelScope Token
});

app.post('/api/tarot-reading', async (req, res) => {
    try {
        const { question, cards } = req.body;
        
        // Construct the prompt
        let cardsDesc = "";
        if (cards && Array.isArray(cards)) {
            cards.forEach(card => {
                const position = card.position || '未知位置';
                const name = card.name || '未知牌名';
                const orientation = card.isReversed ? "逆位" : "正位";
                const meaning = card.meaning || '';
                cardsDesc += `- ${position}: ${name} (${orientation})\n  牌义: ${meaning}\n`;
            });
        }

        const prompt = `
用户问题: ${question}

抽出的塔罗牌:
${cardsDesc}

请根据用户的问题和上述牌阵，为用户提供一个综合的塔罗牌解读。
解读应包含：
1. 针对问题的直接回答。
2. 结合牌阵整体能量的分析。
3. 对未来的建议。

请用温暖、神秘且专业的语气回答。
请直接输出纯文本，不要使用Markdown格式（如**粗体**、# 标题等），不要包含 * 或 # 符号。
`;

        const response = await client.chat.completions.create({
            model: 'Qwen/Qwen3-Coder-480B-A35B-Instruct',
            messages: [
                {
                    role: 'system',
                    content: '你是一个专业的塔罗牌占卜师，你会根据用户的问题和用户所抽出的牌为用户提供专业的塔罗牌分析和建议'
                },
                {
                    role: 'user',
                    content: prompt
                }
            ],
            stream: false
        });
        
        let result = response.choices[0].message.content;
        
        // Post-processing to remove unwanted symbols
        result = result.replace(/[\*#]/g, '');
        
        res.json({ reading: result });
        
    } catch (error) {
        console.error("Error calling LLM:", error);
        res.status(500).json({ error: error.message });
    }
});

const PORT = 5000;
app.listen(PORT, () => {
    console.log(`Tarot Server running on port ${PORT}`);
});
