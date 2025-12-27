from flask import Flask, request, jsonify
from flask_cors import CORS
from openai import OpenAI
import os

app = Flask(__name__)
CORS(app)  # Enable CORS for all routes

# Initialize OpenAI client with ModelScope config
# Note: In a real app, API keys should be in environment variables
client = OpenAI(
    base_url='https://api-inference.modelscope.cn/v1',
    api_key='ms-51b57b05-b704-460e-bc81-4e021f282883', # ModelScope Token
)

@app.route('/api/tarot-reading', methods=['POST'])
def tarot_reading():
    data = request.json
    question = data.get('question', '')
    cards = data.get('cards', [])
    
    # Construct the prompt
    cards_desc = ""
    for card in cards:
        position = card.get('position', '未知位置')
        name = card.get('name', '未知牌名')
        orientation = "逆位" if card.get('isReversed') else "正位"
        meaning = card.get('meaning', '')
        cards_desc += f"- {position}: {name} ({orientation})\n  牌义: {meaning}\n"

    prompt = f"""
用户问题: {question}

抽出的塔罗牌:
{cards_desc}

请根据用户的问题和上述牌阵，为用户提供一个综合的塔罗牌解读。
解读应包含：
1. 针对问题的直接回答。
2. 结合牌阵整体能量的分析。
3. 对未来的建议。

请用温暖、神秘且专业的语气回答。
"""

    try:
        response = client.chat.completions.create(
            model='Qwen/Qwen3-Coder-480B-A35B-Instruct',
            messages=[
                {
                    'role': 'system',
                    'content': '你是一个专业的塔罗牌占卜师，你会根据用户的问题和用户所抽出的牌为用户提供专业的塔罗牌分析和建议'
                },
                {
                    'role': 'user',
                    'content': prompt
                }
            ],
            stream=False 
        )
        
        result = response.choices[0].message.content
        return jsonify({'reading': result})
        
    except Exception as e:
        print(f"Error calling LLM: {e}")
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    print("Starting Tarot Server on port 5000...")
    app.run(debug=True, port=5000)
