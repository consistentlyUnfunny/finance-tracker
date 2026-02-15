import base64 # convert image binary data into base64 (a string), and convert it back
import json, os, requests
from dotenv import load_dotenv

# load variable from .env into the system
load_dotenv()

# get api key from .env
API_KEY = os.getenv("API_KEY")

"""
why convert to base64 not use binary?
    1. protocol: binary is not a good way to represent something over http cause it might read as control characters, stopping operations etc
    2. json doesn't allow putting binary in body
"""


def load_prompt(file_path= "prompt.txt"):
    with open(file_path, 'r') as f:
        return f.read()

def analyse_receipt(base64_image, extension=".jpg", model_name="nvidia/nemotron-nano-12b-v2-vl:free"):
    url = "https://openrouter.ai/api/v1/chat/completions"
    mime_type = "image/png" if "png" in extension.lower() else "image/jpeg"
    prompt = load_prompt()
    try:
        response = requests.post(
            url=url,
            headers={
                "Authorization": f"Bearer {API_KEY}",
                "Content-Type": "application/json",
                # "HTTP-Referer": "<YOUR_SITE_URL>", # Optional. Site URL for rankings on openrouter.ai.
                # "X-Title": "<YOUR_SITE_NAME>", # Optional. Site title for rankings on openrouter.ai.
            },
            data=json.dumps({
                "model": model_name,
                "messages": [
                {
                    "role": "user",
                    "content": [
                    {
                        "type": "text",
                        "text": prompt
                    },
                    {
                        "type": "image_url",
                        "image_url": {
                        "url": f"data:{mime_type};base64,{base64_image}"
                        }
                    }
                    ]
                }
                ],
                "response_format": { "type": "json_object" }
            }), timeout= 30
        )
        # Handle Rate Limiting 
        if response.status_code == 429:
            print("NETWORK ERROR: Rate limit reached (429).")
            return {"error": "Too many requests. Please wait a minute."}

        response.raise_for_status()
        result = response.json()

        # DEFENSIVE CHECK: Verify structure before accessing 
        if 'choices' not in result or not result['choices']:
            print(f"DATA ERROR: Unexpected response format: {result}")
            return {"error": "AI returned an empty or invalid response structure."}

        content_string = result['choices'][0]['message'].get('content', "")



        #  AI sometimes wraps JSON in ```json markdown blocks
        clean_json = content_string.replace("```json", "").replace("```", "").strip()

        if not clean_json:
            return {"error": "AI response was empty"}
        
        return json.loads(clean_json)
    
    except requests.exceptions.RequestException as e:
        print(f"NETWORK ERROR: Could not reach OpenRouter. {e}")
        return {"error": "Network connectivity issue"}
    
    except json.JSONDecodeError as e:
        print(f"AI ERROR: Could not parse JSON. {e}")
        print(f"Raw Output: {content_string}")
        return {"error": "AI response was not valid JSON"}

    except (KeyError, IndexError) as e:
        print(f"DATA ERROR: API structure changed or key missing. {e}")
        return {"error": "Unexpected data format from AI"}

def encode_image(image_path):
    with open(image_path, 'rb') as image_file:
        # read binary
        bin_data = image_file.read()

        # convert bin into base 64
        base64_bytes = base64.b64encode(bin_data)

        # convert bytes into utf string for json
        decoded = base64_bytes.decode('utf-8')
        
        return decoded

