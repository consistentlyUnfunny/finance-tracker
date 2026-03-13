from enum  import Enum

class AiModel(str, Enum):
    # Cloud-based models (via OpenRouter)
    NEMOTRON = "nvidia/nemotron-nano-12b-v2-vl:free"
    GEMINI = "google/gemini-2.0-flash-exp:free"

    # Local-based models (via Ollama)
    MINISTRAL = "ministral-3:8b" 