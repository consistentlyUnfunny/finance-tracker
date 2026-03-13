import base64 # convert image binary data into base64 (a string), and convert it back
import json, os, requests
from dotenv import load_dotenv
from enums import AiModel

# load variable from .env into the system
load_dotenv()

# get api key from .env
API_KEY = os.getenv("API_KEY")

OPENROUTER_URL = "https://openrouter.ai/api/v1/chat/completions"
OLLAMA_URL = "http://localhost:11434/api/chat"

"""
why convert to base64 not use binary?
    1. protocol: binary is not a good way to represent something over http cause it might read as control characters, stopping operations etc
    2. json doesn't allow putting binary in body
"""


def load_prompt(file_path= "prompt.txt"):
    with open(file_path, 'r') as f:
        return f.read()

def analyse_receipt(base64_image, model: AiModel, extension=".jpg"):
    mime_type = "image/png" if "png" in extension.lower() else "image/jpeg"
    prompt = load_prompt()
    is_local = (model == AiModel.MINISTRAL)

    if is_local:
        url = OLLAMA_URL
        headers = {}
        payload = {
            "model": model.value,
            "messages": [{"role": "user", "content": prompt, "images": [base64_image]}],
            "stream": False,
            "format": "json"
        }
    else:
        url = OPENROUTER_URL
        headers = {"Authorization": f"Bearer {API_KEY}"}
        payload = {
            "model": model.value,
            "messages": [{
                "role": "user",
                "content": [
                    {"type": "text", "text": prompt},
                    {"type": "image_url", "image_url": {"url": f"data:{mime_type};base64,{base64_image}"}}
                ]
            }],
            "stream": False,
            "response_format": {"type": "json_object"}
        }

    try:
        headers = {"Authorization": f"Bearer {API_KEY}"} if not is_local else {}
        response = requests.post(url, json=payload, headers=headers, timeout=60)
        
        if response.status_code == 429:
            return {"error": "Rate limit reached. Please wait."}

        response.raise_for_status()
        result = response.json()

        # Extract content based on API structure
        content = result['choices'][0]['message']['content'] if not is_local else result['message']['content']
        
        # Clean and parse JSON
        clean_json = content.replace("```json", "").replace("```", "").strip()
        return json.loads(clean_json)

    except Exception as e:
        print(f"AI ERROR ({'Local' if is_local else 'Cloud'}): {e}")
        return {"error": str(e)}

def encode_image(image_path):
    with open(image_path, 'rb') as image_file:
        # read binary
        bin_data = image_file.read()

        # convert bin into base 64
        base64_bytes = base64.b64encode(bin_data)

        # convert bytes into utf string for json
        decoded = base64_bytes.decode('utf-8')
        
        return decoded

