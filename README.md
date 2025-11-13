# ClassSense 🎓

**Real-Time Classroom Comprehension Tracker**

ClassSense is a production-ready web application that enables students to provide anonymous real-time feedback during lectures, while professors monitor comprehension patterns and receive AI-powered insights from Claude.

## Features

### For Students 📱
- **One-tap emotion buttons**: 6 mobile-friendly buttons (😊 Got it, 🤔 Confused, ⚡ Too fast, 🐌 Too slow, 😵 Lost thread, 🧱 Need example)
- **Anonymous feedback**: No login required, completely private
- **Mobile-first design**: Large touch targets optimized for smartphones
- **Instant submission**: Real-time reaction tracking with haptic feedback

### For Professors 📊
- **Real-time confusion graph**: Live visualization of student comprehension over time
- **Emotion stream**: Live feed of incoming student reactions
- **Spike detection**: Automatic alerts when confusion rises suddenly (2σ above baseline)
- **AI-powered insights**: Claude analyzes patterns to suggest:
  - Likely student questions (phrased as students would ask)
  - Possible misconceptions
  - Example types that might help
  - Confusion clusters with timeframes
- **WebSocket updates**: Instant updates without page refresh
- **Session management**: Multiple sessions supported

### Claude Integration 🤖
- **Interpretation Engine Only**: Claude never generates teaching content or makes decisions
- **Always includes confidence scores**: Every insight has a 0-1 confidence rating
- **Uncertainty markers**: Explicitly notes data limitations and ambiguities
- **Three analysis modes**:
  - Realtime analysis (last 60s)
  - Spike insights (specific confusion spike)
  - Post-lecture summary (full session)
- **Smart caching**: 5-minute cache to reduce API costs

## Tech Stack

**Backend:**
- Node.js + Express
- WebSocket (ws)
- SQLite (better-sqlite3)
- Anthropic API (claude-sonnet-4-20250514)

**Frontend:**
- React 18
- Vite
- TailwindCSS
- Recharts
- React Router

## Installation

### Prerequisites
- Node.js 18+
- npm or yarn
- Anthropic API key ([get one here](https://console.anthropic.com/))

### Quick Start

1. **Clone and navigate to the project:**
```bash
cd classsense
```

2. **Setup Backend:**
```bash
cd backend
npm install
cp .env.example .env
# Edit .env and add your ANTHROPIC_API_KEY
nano .env
```

3. **Setup Frontend:**
```bash
cd ../frontend
npm install
```

4. **Start the servers:**

In one terminal (backend):
```bash
cd backend
npm run dev
```

In another terminal (frontend):
```bash
cd frontend
npm run dev
```

5. **Open your browser:**
- Homepage: http://localhost:3000
- Backend API: http://localhost:3001

## Configuration

### Backend (.env)
```env
ANTHROPIC_API_KEY=your_api_key_here
PORT=3001
```

### Frontend (vite.config.js)
The frontend proxies API requests to the backend automatically. If you change the backend port, update the proxy configuration.

## API Endpoints

### REST API
```
POST   /api/reactions                    # Submit a reaction
GET    /api/reactions/:sessionId         # Get all reactions
GET    /api/aggregate/:sessionId         # Get aggregated data
POST   /api/detect-spikes/:sessionId     # Detect confusion spikes
POST   /api/analyze/realtime/:sessionId  # Get AI analysis (realtime)
POST   /api/analyze/spike/:sessionId     # Get AI analysis (spike)
POST   /api/analyze/summary/:sessionId   # Get AI summary (full session)
GET    /api/sessions                     # List all sessions
```

### WebSocket
```
URL: ws://localhost:3001?session={sessionId}

Events:
- CONNECTED: Welcome message
- NEW_REACTION: New student reaction
- REALTIME_ANALYSIS: AI analysis result
- SPIKE_ANALYSIS: Spike analysis result
- PING/PONG: Heartbeat
```

## Project Structure

```
classsense/
├── backend/
│   ├── package.json
│   ├── server.js              # Express + WebSocket server
│   ├── db.js                  # SQLite schema + queries
│   ├── spikeDetector.js       # Spike detection algorithm
│   ├── claudeService.js       # Claude API integration
│   ├── prompts.js             # System prompts for Claude
│   ├── .env.example
│   └── classsense.db          # SQLite database (auto-created)
├── frontend/
│   ├── package.json
│   ├── vite.config.js
│   ├── tailwind.config.js
│   ├── postcss.config.js
│   ├── index.html
│   └── src/
│       ├── main.jsx
│       ├── App.jsx            # Router setup
│       ├── index.css
│       ├── pages/
│       │   ├── StudentView.jsx        # Student interface
│       │   └── ProfessorDashboard.jsx # Professor dashboard
│       ├── components/
│       │   ├── EmotionButton.jsx      # Emotion button
│       │   ├── ConfusionGraph.jsx     # Recharts graph
│       │   ├── EmotionStream.jsx      # Live feed
│       │   ├── SpikeAlert.jsx         # Spike notification
│       │   └── ClaudeInsights.jsx     # AI insights display
│       └── services/
│           └── api.js                 # REST + WebSocket client
└── README.md
```

## How It Works

### 1. Student Submits Reaction
- Student taps emotion button
- Frontend calls `POST /api/reactions`
- Backend stores in SQLite and broadcasts via WebSocket
- Professor's dashboard updates in real-time

### 2. Spike Detection
- Backend analyzes reactions using sliding window algorithm (30s windows, 15s slide)
- Compares each window to baseline (previous 5 windows)
- Triggers spike if: `confusionRate > mean + (2.0 * stdDev)` and ≥3 events
- Deduplicates overlapping spikes

### 3. AI Analysis
- Professor requests analysis (manual or auto on spike)
- Backend calls Claude API with system prompt + reaction data
- Claude returns structured JSON with:
  - Confusion clusters with timeframes
  - Student-phrased questions
  - Possible misconceptions
  - Example type suggestions
  - Confidence scores for everything
- Result cached for 5 minutes
- Frontend displays insights in expandable sections

### 4. Data Flow
```
Student → REST API → SQLite
                ↓
         WebSocket broadcast
                ↓
         Professor Dashboard
                ↓
         Request Analysis
                ↓
         Claude API
                ↓
         Cached Result
                ↓
         Display Insights
```

## Database Schema

### reactions
```sql
CREATE TABLE reactions (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  timestamp INTEGER NOT NULL,
  emotion TEXT NOT NULL,
  topic_segment TEXT,
  session_id TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### topic_segments
```sql
CREATE TABLE topic_segments (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  title TEXT NOT NULL,
  start_time INTEGER NOT NULL,
  end_time INTEGER,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

### analysis_cache
```sql
CREATE TABLE analysis_cache (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  session_id TEXT NOT NULL,
  analysis_type TEXT NOT NULL,
  input_hash TEXT NOT NULL,
  result TEXT NOT NULL,
  created_at DATETIME DEFAULT CURRENT_TIMESTAMP
);
```

## Claude System Prompts

ClassSense uses carefully crafted system prompts to ensure Claude acts as an **interpretation engine**, not a decision-maker:

- **Never generates teaching content** or lesson plans
- **Always includes confidence scores** (0-1) for every insight
- **Explicitly marks uncertainty** when data is ambiguous
- **Frames outputs as observations**, not instructions
- **Professor makes ALL decisions** about what to do with insights

See `backend/prompts.js` for full prompts.

## Deployment

### Backend
Deploy to any Node.js hosting service (Heroku, Railway, Render, etc.):
1. Set `ANTHROPIC_API_KEY` environment variable
2. Set `PORT` if required by host
3. SQLite database persists locally (use PostgreSQL for production)

### Frontend
Deploy to any static hosting service (Vercel, Netlify, Cloudflare Pages, etc.):
1. Build: `npm run build`
2. Deploy `dist/` folder
3. Set environment variables for API URL if different from localhost

## Development

### Hot Reload
Both backend and frontend support hot reload:
- Backend: `npm run dev` (uses Node.js `--watch` flag)
- Frontend: `npm run dev` (Vite HMR)

### Testing
Open multiple browser tabs:
1. One for Professor Dashboard: `http://localhost:3000/professor/{sessionId}`
2. Multiple for Student View: `http://localhost:3000/student/{sessionId}`
3. Click emotion buttons in student views
4. Watch dashboard update in real-time

## Troubleshooting

### Backend won't start
- Check that `ANTHROPIC_API_KEY` is set in `.env`
- Verify port 3001 is available
- Check Node.js version (18+)

### Frontend won't connect to backend
- Verify backend is running on port 3001
- Check browser console for errors
- Verify proxy configuration in `vite.config.js`

### WebSocket disconnects
- WebSocket auto-reconnects up to 5 times
- Check browser console for connection errors
- Verify firewall/proxy isn't blocking WebSocket connections

### Claude API errors
- Verify API key is valid
- Check API rate limits
- Review error messages in backend logs
- Claude responses are cached, so retries may use cache

## Contributing

This is a demo project. Feel free to fork and customize for your needs!

## License

MIT License - See LICENSE file for details

## Credits

Built with:
- [Anthropic Claude API](https://www.anthropic.com/claude)
- [React](https://react.dev/)
- [Vite](https://vitejs.dev/)
- [TailwindCSS](https://tailwindcss.com/)
- [Recharts](https://recharts.org/)

---

**Ready to track classroom comprehension in real-time!** 🚀

For questions or issues, please refer to the DEMO_SCRIPT.md for usage examples.
