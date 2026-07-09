import os
import pymongo
import json
import uuid

# Lightweight manual .env file loader
env_path = os.path.join(os.path.dirname(__file__), '.env')
if os.path.exists(env_path):
    with open(env_path, 'r') as f:
        for line in f:
            line = line.strip()
            if line and not line.startswith('#') and '=' in line:
                key, val = line.split('=', 1)
                os.environ[key.strip()] = val.strip().strip('"').strip("'")

# Read connection URI from environment
MONGO_URI = os.getenv("MONGO_URI", "")
MONGO_DB_NAME = os.getenv("MONGO_DB_NAME", "hotel_booking_db")

# Detect placeholder values
if not MONGO_URI or "your-cluster-url" in MONGO_URI or "<username>" in MONGO_URI:
    MONGO_URI = "mongodb://localhost:27017/"

# Default Seed Data
SEED_HOTELS = [
    {
        "hotel_id": 101,
        "hotel_name": "Grand Palace",
        "location": "MG Road",
        "city": "Bangalore",
        "rating": 4.5,
        "contact": "9876543210",
        "email": "grand@gmail.com"
    },
    {
        "hotel_id": 102,
        "hotel_name": "Hyatt Regency",
        "location": "Gachibowli",
        "city": "Hyderabad",
        "rating": 4.8,
        "contact": "9988776655",
        "email": "hyatt.regency@hyatt.com"
    },
    {
        "hotel_id": 103,
        "hotel_name": "Novotel",
        "location": "Juhu",
        "city": "Mumbai",
        "rating": 4.6,
        "contact": "9123456789",
        "email": "novotel.juhu@accor.com"
    },
    {
        "hotel_id": 104,
        "hotel_name": "Taj Hotel",
        "location": "Colaba",
        "city": "Mumbai",
        "rating": 4.9,
        "contact": "9223344556",
        "email": "taj.mumbai@ihcl.com"
    },
    {
        "hotel_id": 105,
        "hotel_name": "Raaj Residency",
        "location": "Lakdikapul",
        "city": "Hyderabad",
        "rating": 4.2,
        "contact": "9334455667",
        "email": "raaj.residency@gmail.com"
    }
]

SEED_ROOMS = [
    {
        "room_id": 201,
        "hotel_name": "Grand Palace",
        "room_number": 301,
        "room_type": "Deluxe",
        "price": 3500,
        "capacity": 2,
        "status": "Available"
    },
    {
        "room_id": 202,
        "hotel_name": "Grand Palace",
        "room_number": 302,
        "room_type": "Suite",
        "price": 6000,
        "capacity": 4,
        "status": "Booked"
    },
    {
        "room_id": 203,
        "hotel_name": "Hyatt Regency",
        "room_number": 101,
        "room_type": "Deluxe",
        "price": 4500,
        "capacity": 2,
        "status": "Available"
    },
    {
        "room_id": 204,
        "hotel_name": "Novotel",
        "room_number": 505,
        "room_type": "Standard",
        "price": 2500,
        "capacity": 2,
        "status": "Available"
    },
    {
        "room_id": 205,
        "hotel_name": "Taj Hotel",
        "room_number": 1001,
        "room_type": "Suite",
        "price": 18000,
        "capacity": 6,
        "status": "Available"
    },
    {
        "room_id": 206,
        "hotel_name": "Raaj Residency",
        "room_number": 201,
        "room_type": "Family Room",
        "price": 7500,
        "capacity": 5,
        "status": "Available"
    }
]

SEED_CUSTOMERS = [
    {
        "customer_id": 501,
        "full_name": "Rahul Sharma",
        "email": "rahul@gmail.com",
        "phone": "9876543210",
        "city": "Hyderabad",
        "address": "KPHB Colony"
    },
    {
        "customer_id": 502,
        "full_name": "Priya Patel",
        "email": "priya@gmail.com",
        "phone": "9988776655",
        "city": "Bangalore",
        "address": "Indiranagar"
    }
]

SEED_BOOKINGS = [
    {
        "booking_id": 9001,
        "customer_name": "Rahul Sharma",
        "hotel_name": "Grand Palace",
        "room_number": 302,
        "check_in": "2026-08-01",
        "check_out": "2026-08-03",
        "total_amount": 12000,
        "booking_status": "Confirmed"
    }
]

SEED_PAYMENTS = [
    {
        "payment_id": 7001,
        "booking_id": 9001,
        "customer_name": "Rahul Sharma",
        "amount": 12000,
        "payment_method": "UPI",
        "payment_status": "Success"
    }
]

class MockInsertOneResult:
    def __init__(self, inserted_id):
        self.inserted_id = inserted_id

class MockUpdateResult:
    def __init__(self, matched_count):
        self.matched_count = matched_count

class MockDeleteResult:
    def __init__(self, deleted_count):
        self.deleted_count = deleted_count

class MockCollection:
    def __init__(self, filepath, seed_data):
        self.filepath = filepath
        self.seed_data = seed_data
        self._ensure_seed_data()

    def _ensure_seed_data(self):
        if not os.path.exists(self.filepath):
            import copy
            data_clone = copy.deepcopy(self.seed_data)
            for doc in data_clone:
                if '_id' not in doc:
                    doc['_id'] = str(uuid.uuid4().hex)[:24]
            self._write_data(data_clone)

    def _read_data(self):
        try:
            with open(self.filepath, 'r') as f:
                return json.load(f)
        except Exception:
            return []

    def _write_data(self, data):
        try:
            with open(self.filepath, 'w') as f:
                json.dump(data, f, indent=4)
        except Exception as e:
            print(f"Failed to write mock data to {self.filepath}: {e}")

    def find(self, filter_dict=None):
        data = self._read_data()
        if not filter_dict:
            return data
        
        filtered = []
        for doc in data:
            match = True
            for k, v in filter_dict.items():
                if doc.get(k) != v:
                    match = False
                    break
            if match:
                filtered.append(doc)
        return filtered

    def find_one(self, filter_dict):
        data = self._read_data()
        for doc in data:
            match = True
            for k, v in filter_dict.items():
                if doc.get(k) != v:
                    match = False
                    break
            if match:
                return doc
        return None

    def insert_one(self, document):
        data = self._read_data()
        if '_id' not in document:
            document['_id'] = str(uuid.uuid4().hex)[:24]
        data.append(document)
        self._write_data(data)
        return MockInsertOneResult(document['_id'])

    def update_one(self, filter_dict, update_dict):
        data = self._read_data()
        matched_count = 0
        set_fields = update_dict.get('$set', {})
        for doc in data:
            match = True
            for k, v in filter_dict.items():
                if doc.get(k) != v:
                    match = False
                    break
            if match:
                doc.update(set_fields)
                matched_count = 1
                break
        if matched_count:
            self._write_data(data)
        return MockUpdateResult(matched_count)

    def delete_one(self, filter_dict):
        data = self._read_data()
        new_data = []
        deleted_count = 0
        for doc in data:
            match = True
            for k, v in filter_dict.items():
                if doc.get(k) != v:
                    match = False
                    break
            if match and deleted_count == 0:
                deleted_count = 1
                continue
            new_data.append(doc)
        if deleted_count:
            self._write_data(new_data)
        return MockDeleteResult(deleted_count)

    def count_documents(self, filter_dict={}):
        return len(self.find(filter_dict))


IS_MOCK_MODE = False
hotels_collection = None
rooms_collection = None
customers_collection = None
bookings_collection = None
payments_collection = None

# Attempt to connect to MongoDB Atlas / Local MongoDB
try:
    # A short timeout ensures we fall back quickly
    client = pymongo.MongoClient(
        MONGO_URI,
        serverSelectionTimeoutMS=1000,
        connectTimeoutMS=1000
    )
    # Check connection
    client.admin.command('ping')
    db = client[MONGO_DB_NAME]
    
    hotels_collection = db["hotels"]
    rooms_collection = db["rooms"]
    customers_collection = db["customers"]
    bookings_collection = db["bookings"]
    payments_collection = db["payments"]
    
    # Check and Seed collections if empty
    import copy
    if hotels_collection.count_documents({}) == 0:
        hotels_collection.insert_many(copy.deepcopy(SEED_HOTELS))
    if rooms_collection.count_documents({}) == 0:
        rooms_collection.insert_many(copy.deepcopy(SEED_ROOMS))
    if customers_collection.count_documents({}) == 0:
        customers_collection.insert_many(copy.deepcopy(SEED_CUSTOMERS))
    if bookings_collection.count_documents({}) == 0:
        bookings_collection.insert_many(copy.deepcopy(SEED_BOOKINGS))
    if payments_collection.count_documents({}) == 0:
        payments_collection.insert_many(copy.deepcopy(SEED_PAYMENTS))
        
    IS_MOCK_MODE = False
    print("Database Status: Connected to MongoDB.")
except Exception as e:
    IS_MOCK_MODE = True
    print(f"Database Status: MongoDB offline/unreachable ({e}). Falling back to JSON database.")
    
    db_dir = os.path.dirname(__file__)
    hotels_collection = MockCollection(os.path.join(db_dir, 'hotels_db.json'), SEED_HOTELS)
    rooms_collection = MockCollection(os.path.join(db_dir, 'rooms_db.json'), SEED_ROOMS)
    customers_collection = MockCollection(os.path.join(db_dir, 'customers_db.json'), SEED_CUSTOMERS)
    bookings_collection = MockCollection(os.path.join(db_dir, 'bookings_db.json'), SEED_BOOKINGS)
    payments_collection = MockCollection(os.path.join(db_dir, 'payments_db.json'), SEED_PAYMENTS)
