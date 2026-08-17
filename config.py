import os
import json
import firebase_admin
from firebase_admin import credentials, firestore

class Config:
    SECRET_KEY = os.environ.get('SECRET_KEY', 'vibhava-venture-portal-secret-key-2026')
    FIREBASE_SERVICE_ACCOUNT = os.environ.get('FIREBASE_SERVICE_ACCOUNT', 'firebase_key.json')

def init_firebase():
    """Initialize Firebase Admin SDK if credentials exist, otherwise return None."""
    if not firebase_admin._apps:
        cred_path = Config.FIREBASE_SERVICE_ACCOUNT
        if os.path.exists(cred_path):
            try:
                cred = credentials.Certificate(cred_path)
                firebase_admin.initialize_app(cred)
                print(f"[Firebase] Successfully initialized Firebase Admin SDK from {cred_path}")
                return firestore.client()
            except Exception as e:
                print(f"[Firebase Warning] Failed to initialize Firebase with {cred_path}: {e}")
        else:
            print("[Firebase Info] Service account key not found. Using local Firestore fallback store.")
    else:
        try:
            return firestore.client()
        except Exception:
            pass
    return None
