from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel
from google import genai
import os
import json

app = FastAPI()

# Configure CORS
origins = [
    "http://localhost:5173",
    "http://127.0.0.1:5173",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Global conversation memory
conversation_memory = []

# Initialize client (Ensure your API key is correct here)
client = genai.Client(api_key="GEMINI_API_KEY")

class ChatRequest(BaseModel):
    user_input: str

@app.post("/reset")
async def reset_conversation():
    global conversation_memory
    conversation_memory = [] # Wipes the backend memory
    return {"status": "success"}

@app.post("/chat")
async def chat_with_minidxo(request: ChatRequest):
    # TOGGLE THIS: True = UI testing, False = Real Gemini API
    USE_MOCK = False 
    
    if USE_MOCK:
        # Branching mock logic for realistic testing
        msg = request.user_input.lower()
        if "fever" in msg:
            res = {"reasoning": "User mentioned fever. Narrowing down to infectious causes.", "ai_response": "I see. Have you also experienced a sore throat or cough?"}
        elif "throat" in msg:
            res = {"reasoning": "User confirms sore throat. Checking for strep/viral patterns.", "ai_response": "Thank you. Final check: Do you have any difficulty swallowing?"}
        else:
            res = {"reasoning": "Initial assessment.", "ai_response": "Hello! I am MiniDxO. Please describe your main symptoms."}
        return json.dumps(res)

    # Real AI call
    for m in client.models.list():
        print(m.name)
    try:
        conversation_memory.append({"role": "user", "content": request.user_input})
        
        response = client.models.generate_content(
        model="gemini-3-flash-preview",
        contents=f"""
        Context: {conversation_memory}. 
        Task: Act as a medical diagnostician. 
        Output ONLY JSON: {{
            'reasoning': 'Explain your diagnostic thought process here.',
            'ai_response': 'Ask the user a follow-up question or provide a diagnosis.',
            'citation': 'Cite a specific source like Mayo Clinic, NIH, or MedlinePlus that supports your reasoning.'
        }}
        """
)
        
        conversation_memory.append({"role": "model", "content": response.text})
        return response.text
        
    except Exception as e:
        # Error handling that reports back to your UI
        error_res = {"reasoning": "Backend Error", "ai_response": f"Error: {str(e)[:50]}"}
        return json.dumps(error_res)