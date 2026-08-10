import sys
import logging
import certifi
from pymongo.errors import ServerSelectionTimeoutError, ConnectionFailure, ConfigurationError
from motor.motor_asyncio import AsyncIOMotorClient
from app.core.config import settings

logger = logging.getLogger(__name__)

class Database:
    client: AsyncIOMotorClient = None
    db = None

db_manager = Database()

async def connect_to_mongo():
    try:
        print("[...] Attempting to connect to MongoDB...")
        # Passing tlsCAFile=certifi.where() ensures python has the root certificates
        db_manager.client = AsyncIOMotorClient(
            settings.MONGODB_URI, 
            serverSelectionTimeoutMS=5000,
            tlsCAFile=certifi.where()
        )
        
        # Issue a simple command to verify the connection
        await db_manager.client.admin.command('ping')
        
        db_manager.db = db_manager.client[settings.DATABASE_NAME]
        
        # Create unique index on email
        await db_manager.db.users.create_index("email", unique=True)
        
        # Module 2: Create indexes for quizzes and questions
        await db_manager.db.quizzes.create_index("quiz_id", unique=True)
        # create compound unique index for quiz_id and question_number
        await db_manager.db.questions.create_index([("quiz_id", 1), ("question_number", 1)], unique=True)
        
        # Module 3: Create indexes for attempts and answers
        try:
            await db_manager.db.attempts.drop_index("student_id_1_quiz_id_1")
        except Exception:
            pass
        await db_manager.db.attempts.create_index([("student_id", 1), ("quiz_id", 1)])
        await db_manager.db.answers.create_index([("attempt_id", 1), ("question_id", 1)], unique=True)
        
        # Seed superadmin ONLY in the production database (not test DB)
        if not settings.DATABASE_NAME.endswith("_test"):
            superadmin_email = "prajwalganiga06@gmail.com"
            existing_superadmin = await db_manager.db.users.find_one({"email": superadmin_email})
            if not existing_superadmin:
                from app.core.security import hash_password
                await db_manager.db.users.insert_one({
                    "name": "Super Admin",
                    "email": superadmin_email,
                    "password_hash": hash_password("prajwal@2026"),
                    "role": "superadmin",
                    "is_active": True
                })
            elif existing_superadmin.get("role") != "superadmin":
                from app.core.security import hash_password
                await db_manager.db.users.update_one(
                    {"email": superadmin_email}, 
                    {"$set": {"role": "superadmin", "password_hash": hash_password("prajwal@2026")}}
                )
            
        print("[OK] MongoDB connected successfully!")
        
    except ServerSelectionTimeoutError as e:
        print("\n[ERROR] MongoDB Connection Failed: Server Selection Timeout")
        print("=====================================================")
        print("This typically happens for one of the following reasons:")
        print("1. [NETWORK] Network/IP Whitelist: Your current IP address is NOT whitelisted in MongoDB Atlas.")
        print("   -> Go to MongoDB Atlas > Network Access > Add IP Address > 'Add Current IP Address'")
        print("2. [SSL] SSL/TLS Error: You might be missing SSL certificates (certifi) or there's a TLS handshake issue.")
        print("   -> Try running: pip install certifi")
        print("3. [DNS] Internet/DNS: Your internet connection is blocking port 27017 or DNS is failing.")
        print(f"Detailed Error: {str(e)}\n")
        sys.exit(1) # Exit application if DB fails
    except ConfigurationError as e:
        print("\n[ERROR] MongoDB Connection Failed: Configuration Error")
        print("=====================================================")
        print("Check your MONGODB_URI in the .env file. It might be malformed.")
        print(f"Detailed Error: {str(e)}\n")
        sys.exit(1)
    except Exception as e:
        print("\n[ERROR] MongoDB Connection Failed: Unexpected Error")
        print("=====================================================")
        print(f"Detailed Error: {str(e)}\n")
        sys.exit(1)

async def close_mongo_connection():
    if db_manager.client is not None:
        db_manager.client.close()

def get_db():
    return db_manager.db
