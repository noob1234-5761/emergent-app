# SaveGoal - Cash-Based Savings Tracker

A comprehensive goal-based savings application that helps users track cash savings and monitor product prices.

## Features

- **Cash Tracking**: Track manual deposits and withdrawals for your savings goals
- **Price Monitoring**: Automatically track product prices from URLs
- **Multiple Goals**: Save for multiple products or custom goals simultaneously
- **Price History Charts**: Visualize price changes over time
- **Goal Completion**: Celebrate when you reach your savings goals
- **Google Authentication**: Secure login via Emergent Authentication

## Tech Stack

- **Backend**: FastAPI + Python
- **Frontend**: React + Tailwind CSS + Shadcn UI
- **Database**: MongoDB
- **Authentication**: Emergent Google OAuth

## Setup

### Backend
```bash
cd /app/backend
pip install -r requirements.txt
uvicorn server:app --host 0.0.0.0 --port 8001 --reload
```

### Frontend
```bash
cd /app/frontend
yarn install
yarn start
```

## Important Notes

### Price Scraping
The price tracking feature uses web scraping to fetch product prices from URLs. **Note**: Many e-commerce websites have anti-scraping measures that may block automated requests. 

**Limitations**:
- Some websites may block scraping attempts
- Price detection accuracy depends on website structure
- Rate limiting may apply for frequent price checks

**Recommendations**:
- Use product URLs from scraping-friendly sites
- Consider implementing a product API integration (e.g., Amazon Product API) for production use
- Add retry logic and caching for better reliability

### Authentication
Authentication uses Emergent's managed Google OAuth service. The flow:
1. User clicks login → redirected to Emergent auth
2. After Google login → redirected back with session_id
3. Frontend exchanges session_id for session_token
4. Session stored in httpOnly cookie for security

See `/app/auth_testing.md` for testing instructions.

## API Endpoints

### Authentication
- `POST /api/auth/session` - Create session from OAuth
- `GET /api/auth/me` - Get current user
- `POST /api/auth/logout` - Logout user

### Goals
- `GET /api/goals` - List all goals
- `POST /api/goals` - Create new goal
- `GET /api/goals/{id}` - Get goal details
- `PATCH /api/goals/{id}` - Update goal
- `DELETE /api/goals/{id}` - Delete goal

### Deposits
- `GET /api/deposits/{goal_id}` - Get goal deposits
- `POST /api/deposits` - Add deposit/withdrawal
- `DELETE /api/deposits/{id}` - Delete deposit

### Price Tracking
- `GET /api/price-history/{goal_id}` - Get price history
- `POST /api/price-check/{goal_id}` - Check current price

### Stats
- `GET /api/stats` - Get dashboard statistics

## Testing

Run comprehensive tests:
```bash
python /app/backend_test.py
```

See test results in `/app/test_reports/`
