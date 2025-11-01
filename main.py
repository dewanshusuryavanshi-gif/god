import io
from fastapi import FastAPI, UploadFile, File, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from transformers import BartTokenizer, BartForConditionalGeneration
from pypdf import PdfReader
from docx import Document
from pdf2image import convert_from_bytes
import pytesseract

app = FastAPI(title="File Summarizer API")

# --- CORS for React Dev Server ---
app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",  # React dev
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# --- Load BART summarization model ---
model_name = "facebook/bart-large-cnn"
tokenizer = BartTokenizer.from_pretrained(model_name)
model = BartForConditionalGeneration.from_pretrained(model_name)
print(f"Model '{model_name}' loaded successfully!")

# --- Utility: Extract text from files ---
def extract_text_from_file(file_bytes: bytes, filename: str) -> str:
    extension = filename.split(".")[-1].lower()
    file_stream = io.BytesIO(file_bytes)

    if extension == "txt":
        try:
            return file_bytes.decode("utf-8")
        except UnicodeDecodeError:
            return file_bytes.decode("latin-1")

    elif extension == "docx":
        document = Document(file_stream)
        text = "\n".join([p.text for p in document.paragraphs if p.text.strip()])
        if not text:
            raise HTTPException(status_code=400, detail="DOCX has no extractable text.")
        return text

    elif extension == "pdf":
        # Try normal text extraction first
        reader = PdfReader(file_stream)
        text = "".join([page.extract_text() or "" for page in reader.pages])
        
        # If no text, fallback to OCR
        if not text.strip():
            images = convert_from_bytes(file_bytes)
            text = "\n".join([pytesseract.image_to_string(img) for img in images])
        
        if not text.strip():
            raise HTTPException(status_code=400, detail="PDF has no extractable text (even after OCR).")
        return text

    else:
        raise HTTPException(status_code=400, detail="Unsupported file type. Use .txt, .pdf, or .docx.")

# --- Summarization endpoint ---
@app.post("/summarize/")
async def summarize_file(file: UploadFile = File(...)):
    file_bytes = await file.read()
    raw_text = extract_text_from_file(file_bytes, file.filename)

    # Split text into chunks if too long
    max_chunk = 1024  # BART max input
    chunks = [raw_text[i:i+max_chunk] for i in range(0, len(raw_text), max_chunk)]
    
    summary_text = ""
    for chunk in chunks:
        inputs = tokenizer.encode(chunk, return_tensors="pt", max_length=1024, truncation=True)
        summary_ids = model.generate(
            inputs,
            max_length=150,
            min_length=40,
            length_penalty=2.0,
            num_beams=4,
            early_stopping=True
        )
        summary_text += tokenizer.decode(summary_ids[0], skip_special_tokens=True) + "\n"

    return {
        "filename": file.filename,
        "summary": summary_text.strip(),
        "original_text_length": len(raw_text)
    }

# --- Health check ---
@app.get("/")
def health_check():
    return {"message": "File Summarizer API is running!", "model_status": "Ready"}
