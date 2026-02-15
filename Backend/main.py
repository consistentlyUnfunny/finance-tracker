"""
Main entry point for the SmartSpend API.
Handles receipt uploads, image processing, and AI data extraction.
"""

from fastapi import FastAPI, UploadFile, File, HTTPException, status, Depends
import shutil
import uuid
import os
import time
from typing import Optional
from datetime import date as py_date

# Pydantic model
from pydantic import BaseModel

#db
from sqlalchemy.orm import Session
from database import init_db, SessionLocal, Receipt

# Internal Services
from processor import process_receipt
from ai_service import encode_image, analyse_receipt

# to not block request from frontend, use cors (cross origin resource sharing)
from fastapi.middleware.cors import CORSMiddleware

frontend_origin = "http://localhost:3000";


app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=[frontend_origin],
    allow_credentials = True,
    allow_methods = ["*"], # allow all methods
    allow_headers = ["*"] # allow all headers
)

# create the db and table if they dont exist
init_db()

# This creates a fresh "worker" (session) for every request and 
# ensures it closes even if the code crashes.
def get_db():
    db = SessionLocal()
    try:
        yield db # yield pauses the function, until called again
    finally:
        db.close()

# config
UPLOAD_DIR = "uploads"
os.makedirs(UPLOAD_DIR, exist_ok=True)

class ReceiptUpdate(BaseModel):
    merchant_name: Optional[str] = None
    amount: float
    currency: Optional[str] = "MYR"
    category: Optional[str] = "Others"
    description: Optional[str] = None
    date: Optional[py_date] = None
    type: Optional[str] = "expense"  

class ReceiptCreate(BaseModel):
    merchant_name: Optional[str] = None
    amount: float
    currency: Optional[str] = "MYR"
    category: Optional[str] = "Others"
    description: Optional[str] = None
    date: Optional[py_date] = None
    type: Optional[str] = "expense" 


@app.post("/upload", status_code=status.HTTP_200_OK) 
async def upload_receipt(file: UploadFile = File(...)): 
    """
    Processes image and returns AI data for frontend review.
    Does NOT save to database yet.
    """
    # File Validation
    if not file.filename:
        raise HTTPException(status_code=400, detail="Filename not provided")
    
    ext = os.path.splitext(file.filename)[1].lower()
    if ext not in [".png", ".jpg", ".jpeg"]:
        raise HTTPException(status_code=415, detail="Only JPG and PNG allowed.")

    # Save and Process Image
    unique_name = f"{uuid.uuid4()}{ext}"
    file_path = os.path.join(UPLOAD_DIR, unique_name)
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)

    if not process_receipt(file_path): 
        raise HTTPException(status_code=500, detail="OpenCV processing failed")

    # AI Extraction
    b64_image = encode_image(file_path)
    
    print("Trying on nemotron")
    ai_result = analyse_receipt(b64_image, ext, model_name="nvidia/nemotron-nano-12b-v2-vl:free")

    if ai_result is None or "error" in ai_result:
        print(f"Primary AI failed, retrying with Gemini...")
        time.sleep(2)  
        ai_result = analyse_receipt(b64_image, ext, model_name="google/gemini-2.0-flash-exp:free")

    # Error Handling
    if ai_result is None or "error" in ai_result:
        error_msg = ai_result.get("error") if ai_result else "AI timeout"
        raise HTTPException(status_code=503, detail=f"AI Analysis failed: {error_msg}")

    # Return JSON to Frontend for Review
    return ai_result


@app.get("/records", status_code=status.HTTP_200_OK)
def get_records(id: Optional[int] = None, db: Session = Depends(get_db)): # depends is like autowire injection, others param are query parameter
    # This is the SQLAlchemy equivalent of 'SELECT * FROM receipts'
    if id is None:
        receipts = db.query(Receipt).all()
        return receipts
    else:
        receipts = db.query(Receipt).filter(Receipt.id == id).first()
        if not receipts:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail=f"No receipt found"
            )
        return receipts

@app.delete("/delete/{receipt_id}", status_code=status.HTTP_204_NO_CONTENT)
def delete_record(receipt_id: int, db: Session = Depends(get_db)):
    receipt = db.query(Receipt).filter(Receipt.id == receipt_id).first()
    # not found
    if not receipt:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Receipt with ID {receipt_id} does not exist"
        )
    # perform deletion
    db.delete(receipt)
    db.commit() # commit changes to make it permanent

    return None # define in annotation (204)

@app.put("/update/{id}")
def update_record(id: int, update_data: ReceiptUpdate, db: Session = Depends(get_db)):
    # find existing record first
    record = db.query(Receipt).filter(Receipt.id == id).first()
    # not found
    if not record:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail=f"Record not found"
        )
    # update with fields provided in the request (only the fields provided, not provided are not updated using exclude_unset=true)
    update_dict = update_data.model_dump(exclude_unset=True) 

    for key, value in update_dict.items():  
        setattr(record, key, value)
    
    db.commit()
    db.refresh(record)

    return {
        "status": "updated",
        "record": record
    }

@app.post("/records", status_code=status.HTTP_201_CREATED)
def create_record(data: ReceiptCreate, db: Session = Depends(get_db)):
    try:
        new_receipt = Receipt(
                    merchant_name=data.merchant_name,
                    amount=data.amount,
                    currency=data.currency,
                    category=data.category,
                    description=data.description,
                    date=data.date,
                    type=data.type 
                )
        db.add(new_receipt)
        db.commit()
        db.refresh(new_receipt)
        return new_receipt
    except Exception as e:
        db.rollback()
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail = f"Database error: {str(e)}"
        )