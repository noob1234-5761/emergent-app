from fastapi import FastAPI, APIRouter, HTTPException, Request, Response, Cookie
from fastapi.responses import JSONResponse
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
import os
import logging
from pathlib import Path
from pydantic import BaseModel, Field, ConfigDict
from typing import List, Optional
import uuid
from datetime import datetime, timezone, timedelta
import requests
from bs4 import BeautifulSoup
import asyncio

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / '.env')

# MongoDB connection
mongo_url = os.environ['MONGO_URL']
client = AsyncIOMotorClient(mongo_url)
db = client[os.environ['DB_NAME']]

# Create the main app without a prefix
app = FastAPI()

# Create a router with the /api prefix
api_router = APIRouter(prefix="/api")

# Define Models
class User(BaseModel):
    model_config = ConfigDict(extra="ignore", populate_by_name=True)
    
    id: str
    email: str
    name: str
    picture: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class UserSession(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    user_id: str
    session_token: str
    expires_at: datetime
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class SavingsGoal(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    user_id: str
    name: str
    target_amount: float
    current_amount: float = 0.0
    type: str  # 'custom' or 'product'
    product_url: Optional[str] = None
    current_price: Optional[float] = None
    image_url: Optional[str] = None
    description: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    updated_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))
    completed: bool = False
    completed_at: Optional[datetime] = None

class SavingsGoalCreate(BaseModel):
    name: str
    target_amount: float
    type: str
    product_url: Optional[str] = None
    description: Optional[str] = None

class SavingsGoalUpdate(BaseModel):
    name: Optional[str] = None
    target_amount: Optional[float] = None
    description: Optional[str] = None

class CashDeposit(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    goal_id: str
    user_id: str
    amount: float
    type: str  # 'deposit' or 'withdrawal'
    note: Optional[str] = None
    created_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

class CashDepositCreate(BaseModel):
    goal_id: str
    amount: float
    type: str
    note: Optional[str] = None

class PriceHistory(BaseModel):
    model_config = ConfigDict(extra="ignore")
    
    id: str = Field(default_factory=lambda: str(uuid.uuid4()))
    goal_id: str
    price: float
    checked_at: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

# Authentication helper
async def get_current_user(request: Request) -> Optional[User]:
    # Check cookie first
    session_token = request.cookies.get('session_token')
    
    # Fallback to Authorization header
    if not session_token:
        auth_header = request.headers.get('Authorization')
        if auth_header and auth_header.startswith('Bearer '):
            session_token = auth_header.split(' ')[1]
    
    if not session_token:
        return None
    
    # Find session
    session = await db.user_sessions.find_one({"session_token": session_token})
    if not session:
        return None
    
    # Check if expired
    expires_at = session['expires_at']
    if isinstance(expires_at, str):
        expires_at = datetime.fromisoformat(expires_at)
    
    # Ensure expires_at is timezone-aware
    if expires_at.tzinfo is None:
        expires_at = expires_at.replace(tzinfo=timezone.utc)
    
    if expires_at < datetime.now(timezone.utc):
        await db.user_sessions.delete_one({"session_token": session_token})
        return None
    
    # Find user
    user_doc = await db.users.find_one({"id": session['user_id']})
    if not user_doc:
        return None
    
    return User(**user_doc)

# Price scraping function
def scrape_product_price(url: str) -> Optional[dict]:
    try:
        headers = {
            'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36'
        }
        response = requests.get(url, headers=headers, timeout=10)
        soup = BeautifulSoup(response.content, 'html.parser')
        
        import re
        potential_prices = []
        
        # Try common price selectors with priority
        price_selectors = [
            {'selector': 'meta[property="og:price:amount"]', 'attr': 'content', 'priority': 10},
            {'selector': 'meta[property="product:price:amount"]', 'attr': 'content', 'priority': 10},
            {'selector': '[itemprop="price"]', 'attr': 'content', 'priority': 9},
            {'selector': 'span[class*="price-current"]', 'attr': 'text', 'priority': 8},
            {'selector': 'span[class*="price_current"]', 'attr': 'text', 'priority': 8},
            {'selector': 'div[class*="price-current"]', 'attr': 'text', 'priority': 8},
            {'selector': 'span[class*="product-price"]', 'attr': 'text', 'priority': 7},
            {'selector': 'span[class*="sale-price"]', 'attr': 'text', 'priority': 7},
            {'selector': 'div[class*="product-price"]', 'attr': 'text', 'priority': 6},
            {'selector': 'span[class*="price"]', 'attr': 'text', 'priority': 5},
            {'selector': 'div[class*="price"]', 'attr': 'text', 'priority': 4},
        ]
        
        for sel in price_selectors:
            elements = soup.select(sel['selector'])
            for elem in elements:
                if sel['attr'] == 'text':
                    text = elem.get_text().strip()
                else:
                    text = elem.get(sel['attr'], '').strip()
                
                # Extract price from text - better regex to capture dollars and cents
                price_matches = re.findall(r'[\$\€\£]?\s?([0-9]{1,3}(?:,?[0-9]{3})*(?:\.[0-9]{2})?)', text)
                for price_match in price_matches:
                    try:
                        price_str = price_match.replace(',', '')
                        price_val = float(price_str)
                        
                        # Filter out unrealistic prices
                        # Skip very small prices (likely shipping, tax, etc.) and very large ones
                        if 1.0 < price_val < 100000:
                            potential_prices.append({
                                'price': price_val,
                                'priority': sel['priority'],
                                'text': text[:50]  # Store context
                            })
                    except ValueError:
                        continue
        
        # Sort by priority, then by price (higher prices more likely to be product price)
        potential_prices.sort(key=lambda x: (x['priority'], x['price']), reverse=True)
        
        price = potential_prices[0]['price'] if potential_prices else None
        
        # Try to get product image
        image_url = None
        img_selectors = [
            'meta[property="og:image"]',
            'img[class*="product"]',
            'img[id*="product"]'
        ]
        for sel in img_selectors:
            img = soup.select_one(sel)
            if img:
                if 'meta' in sel:
                    image_url = img.get('content')
                else:
                    image_url = img.get('src')
                break
        
        return {'price': price, 'image_url': image_url}
    except Exception as e:
        logging.error(f"Error scraping price: {e}")
        return None

# Auth Routes
@api_router.post("/auth/session")
async def create_session(request: Request, response: Response):
    data = await request.json()
    session_id = request.headers.get('X-Session-ID') or data.get('session_id')
    
    if not session_id:
        raise HTTPException(status_code=400, detail="Session ID required")
    
    # Call Emergent auth service
    try:
        auth_response = requests.get(
            'https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data',
            headers={'X-Session-ID': session_id},
            timeout=10
        )
        
        if auth_response.status_code != 200:
            raise HTTPException(status_code=401, detail="Invalid session")
        
        user_data = auth_response.json()
        
        # Check if user exists
        existing_user = await db.users.find_one({"email": user_data['email']})
        
        if not existing_user:
            # Create new user
            user = User(
                id=str(uuid.uuid4()),
                email=user_data['email'],
                name=user_data['name'],
                picture=user_data.get('picture')
            )
            user_dict = user.model_dump()
            user_dict['created_at'] = user_dict['created_at'].isoformat()
            await db.users.insert_one(user_dict)
            user_id = user.id
        else:
            user_id = existing_user['id']
        
        # Create session
        session_token = user_data['session_token']
        session = UserSession(
            user_id=user_id,
            session_token=session_token,
            expires_at=datetime.now(timezone.utc) + timedelta(days=7)
        )
        session_dict = session.model_dump()
        session_dict['created_at'] = session_dict['created_at'].isoformat()
        session_dict['expires_at'] = session_dict['expires_at'].isoformat()
        
        # Delete old sessions
        await db.user_sessions.delete_many({"user_id": user_id})
        await db.user_sessions.insert_one(session_dict)
        
        # Set cookie
        response.set_cookie(
            key="session_token",
            value=session_token,
            httponly=True,
            secure=True,
            samesite="none",
            max_age=7 * 24 * 60 * 60,
            path="/"
        )
        
        return {"success": True, "user_id": user_id}
    
    except requests.RequestException as e:
        logging.error(f"Auth error: {e}")
        raise HTTPException(status_code=500, detail="Authentication failed")

@api_router.get("/auth/me")
async def get_me(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    return user

@api_router.post("/auth/logout")
async def logout(request: Request, response: Response):
    session_token = request.cookies.get('session_token')
    if session_token:
        await db.user_sessions.delete_many({"session_token": session_token})
    
    response.delete_cookie("session_token", path="/", samesite="none", secure=True)
    return {"success": True}

# Goals Routes
@api_router.get("/goals", response_model=List[SavingsGoal])
async def get_goals(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    goals = await db.savings_goals.find({"user_id": user.id}, {"_id": 0}).to_list(1000)
    for goal in goals:
        for field in ['created_at', 'updated_at', 'completed_at']:
            if field in goal and isinstance(goal[field], str):
                goal[field] = datetime.fromisoformat(goal[field])
    
    return goals

@api_router.post("/goals", response_model=SavingsGoal)
async def create_goal(goal_input: SavingsGoalCreate, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    goal = SavingsGoal(
        user_id=user.id,
        name=goal_input.name,
        target_amount=goal_input.target_amount,
        type=goal_input.type,
        product_url=goal_input.product_url,
        description=goal_input.description
    )
    
    # If product URL provided, scrape price
    if goal.product_url:
        scraped = scrape_product_price(goal.product_url)
        if scraped:
            if scraped['price']:
                goal.current_price = scraped['price']
                # Save initial price history
                price_history = PriceHistory(goal_id=goal.id, price=scraped['price'])
                ph_dict = price_history.model_dump()
                ph_dict['checked_at'] = ph_dict['checked_at'].isoformat()
                await db.price_history.insert_one(ph_dict)
            
            if scraped['image_url']:
                goal.image_url = scraped['image_url']
    
    goal_dict = goal.model_dump()
    goal_dict['created_at'] = goal_dict['created_at'].isoformat()
    goal_dict['updated_at'] = goal_dict['updated_at'].isoformat()
    if goal_dict.get('completed_at'):
        goal_dict['completed_at'] = goal_dict['completed_at'].isoformat()
    
    await db.savings_goals.insert_one(goal_dict)
    return goal

@api_router.get("/goals/{goal_id}", response_model=SavingsGoal)
async def get_goal(goal_id: str, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    goal = await db.savings_goals.find_one({"id": goal_id, "user_id": user.id}, {"_id": 0})
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    
    for field in ['created_at', 'updated_at', 'completed_at']:
        if field in goal and isinstance(goal[field], str):
            goal[field] = datetime.fromisoformat(goal[field])
    
    return goal

@api_router.patch("/goals/{goal_id}", response_model=SavingsGoal)
async def update_goal(goal_id: str, goal_update: SavingsGoalUpdate, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    goal = await db.savings_goals.find_one({"id": goal_id, "user_id": user.id})
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    
    update_data = {k: v for k, v in goal_update.model_dump().items() if v is not None}
    update_data['updated_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.savings_goals.update_one(
        {"id": goal_id},
        {"$set": update_data}
    )
    
    updated_goal = await db.savings_goals.find_one({"id": goal_id}, {"_id": 0})
    for field in ['created_at', 'updated_at', 'completed_at']:
        if field in updated_goal and isinstance(updated_goal[field], str):
            updated_goal[field] = datetime.fromisoformat(updated_goal[field])
    
    return updated_goal

@api_router.delete("/goals/{goal_id}")
async def delete_goal(goal_id: str, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    result = await db.savings_goals.delete_one({"id": goal_id, "user_id": user.id})
    if result.deleted_count == 0:
        raise HTTPException(status_code=404, detail="Goal not found")
    
    # Delete related deposits and price history
    await db.cash_deposits.delete_many({"goal_id": goal_id})
    await db.price_history.delete_many({"goal_id": goal_id})
    
    return {"success": True}

# Deposits Routes
@api_router.get("/deposits/{goal_id}", response_model=List[CashDeposit])
async def get_deposits(goal_id: str, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    deposits = await db.cash_deposits.find(
        {"goal_id": goal_id, "user_id": user.id},
        {"_id": 0}
    ).sort("created_at", -1).to_list(1000)
    
    for deposit in deposits:
        if isinstance(deposit.get('created_at'), str):
            deposit['created_at'] = datetime.fromisoformat(deposit['created_at'])
    
    return deposits

@api_router.post("/deposits", response_model=CashDeposit)
async def create_deposit(deposit_input: CashDepositCreate, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Verify goal exists
    goal = await db.savings_goals.find_one({"id": deposit_input.goal_id, "user_id": user.id})
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    
    deposit = CashDeposit(
        goal_id=deposit_input.goal_id,
        user_id=user.id,
        amount=deposit_input.amount,
        type=deposit_input.type,
        note=deposit_input.note
    )
    
    deposit_dict = deposit.model_dump()
    deposit_dict['created_at'] = deposit_dict['created_at'].isoformat()
    await db.cash_deposits.insert_one(deposit_dict)
    
    # Update goal current_amount
    amount_change = deposit.amount if deposit.type == 'deposit' else -deposit.amount
    new_amount = goal['current_amount'] + amount_change
    
    update_data = {
        'current_amount': new_amount,
        'updated_at': datetime.now(timezone.utc).isoformat()
    }
    
    # Check if goal completed
    if new_amount >= goal['target_amount'] and not goal.get('completed'):
        update_data['completed'] = True
        update_data['completed_at'] = datetime.now(timezone.utc).isoformat()
    
    await db.savings_goals.update_one(
        {"id": deposit_input.goal_id},
        {"$set": update_data}
    )
    
    return deposit

@api_router.delete("/deposits/{deposit_id}")
async def delete_deposit(deposit_id: str, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    deposit = await db.cash_deposits.find_one({"id": deposit_id, "user_id": user.id})
    if not deposit:
        raise HTTPException(status_code=404, detail="Deposit not found")
    
    # Update goal amount
    goal = await db.savings_goals.find_one({"id": deposit['goal_id']})
    if goal:
        amount_change = -deposit['amount'] if deposit['type'] == 'deposit' else deposit['amount']
        new_amount = goal['current_amount'] + amount_change
        
        await db.savings_goals.update_one(
            {"id": deposit['goal_id']},
            {"$set": {
                'current_amount': new_amount,
                'updated_at': datetime.now(timezone.utc).isoformat()
            }}
        )
    
    await db.cash_deposits.delete_one({"id": deposit_id})
    return {"success": True}

# Price History Routes
@api_router.get("/price-history/{goal_id}")
async def get_price_history(goal_id: str, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    # Verify goal belongs to user
    goal = await db.savings_goals.find_one({"id": goal_id, "user_id": user.id})
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    
    history = await db.price_history.find(
        {"goal_id": goal_id},
        {"_id": 0}
    ).sort("checked_at", 1).to_list(1000)
    
    for item in history:
        if isinstance(item.get('checked_at'), str):
            item['checked_at'] = datetime.fromisoformat(item['checked_at'])
    
    return history

@api_router.post("/price-check/{goal_id}")
async def check_price(goal_id: str, request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    goal = await db.savings_goals.find_one({"id": goal_id, "user_id": user.id})
    if not goal:
        raise HTTPException(status_code=404, detail="Goal not found")
    
    if not goal.get('product_url'):
        raise HTTPException(status_code=400, detail="No product URL for this goal")
    
    scraped = scrape_product_price(goal['product_url'])
    if not scraped or not scraped['price']:
        raise HTTPException(status_code=500, detail="Failed to scrape price")
    
    # Save price history
    price_history = PriceHistory(goal_id=goal_id, price=scraped['price'])
    ph_dict = price_history.model_dump()
    ph_dict['checked_at'] = ph_dict['checked_at'].isoformat()
    await db.price_history.insert_one(ph_dict)
    
    # Update goal current price
    await db.savings_goals.update_one(
        {"id": goal_id},
        {"$set": {
            'current_price': scraped['price'],
            'updated_at': datetime.now(timezone.utc).isoformat()
        }}
    )
    
    return {"success": True, "price": scraped['price']}

# Dashboard stats
@api_router.get("/stats")
async def get_stats(request: Request):
    user = await get_current_user(request)
    if not user:
        raise HTTPException(status_code=401, detail="Not authenticated")
    
    goals = await db.savings_goals.find({"user_id": user.id}).to_list(1000)
    
    total_saved = sum(g['current_amount'] for g in goals)
    total_target = sum(g['target_amount'] for g in goals)
    active_goals = len([g for g in goals if not g.get('completed')])
    completed_goals = len([g for g in goals if g.get('completed')])
    
    return {
        "total_saved": total_saved,
        "total_target": total_target,
        "active_goals": active_goals,
        "completed_goals": completed_goals
    }

# Include the router in the main app
app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=os.environ.get('CORS_ORIGINS', '*').split(','),
    allow_methods=["*"],
    allow_headers=["*"],
)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

@app.on_event("shutdown")
async def shutdown_db_client():
    client.close()