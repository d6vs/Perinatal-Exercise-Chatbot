import sys
import httpx
import time

def upload_book(filepath: str):
    print(f"Uploading {filepath} to ingestion API...")
    url = "http://localhost:8000/api/v1/ingest"
    
    try:
        with open(filepath, "rb") as f:
            files = {"file": (filepath.split("/")[-1].split("\\")[-1], f, "application/pdf")}
            response = httpx.post(url, files=files, timeout=60.0)
            
        if response.status_code == 200:
            print("Upload started successfully! Check your server terminal window.")
            print("The server will print a line like: 'Using Pinecone namespace: book_XXXXXXXX'")
            print("Wait for the indexing to complete, then copy that namespace into your .env file!")
        else:
            print(f"Error starting upload: {response.status_code} - {response.text}")
            
    except FileNotFoundError:
        print(f"File not found: {filepath}")
    except Exception as e:
        print(f"Error connecting to server. Is it running? Details: {e}")

if __name__ == "__main__":
    if len(sys.argv) < 2:
        print("Usage: python upload_book.py path/to/your/final_book.pdf")
        sys.exit(1)
        
    upload_book(sys.argv[1])
