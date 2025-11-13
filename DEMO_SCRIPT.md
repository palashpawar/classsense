# ClassSense Demo Script

This document provides step-by-step instructions for demonstrating ClassSense's features.

## Prerequisites
- Backend running on http://localhost:3001
- Frontend running on http://localhost:3000
- Anthropic API key configured in backend/.env
- Multiple browser tabs or devices available

## Quick Demo (5 minutes)

### Setup (30 seconds)
1. Open http://localhost:3000 in your browser
2. Note the generated Session ID
3. Click "Student View" to open student interface
4. Open "Professor Dashboard" in a new tab

### Student Demo (30 seconds)
**Goal:** Show one-tap emotion feedback

1. In the Student View tab:
   - Point out the 6 large emotion buttons
   - Tap "😊 Got it" - notice the animation and "✓ Sent!" confirmation
   - Tap "🤔 Confused" a few times
   - Tap "⚡ Too fast" multiple times rapidly
   - Show reaction count increasing

**Key Points:**
- Mobile-first design with large touch targets
- Instant feedback with animations
- Anonymous (no login required)
- Works on any device

### Professor Demo (2 minutes)
**Goal:** Show real-time monitoring and AI insights

1. Switch to Professor Dashboard tab:
   - **Stats Row:** Point out:
     - Total Reactions increasing
     - Confusion Rate percentage
     - Spikes Detected counter

   - **Confusion Graph:**
     - Show red area chart plotting confusion over time
     - Point out the timeline on X-axis

   - **Live Emotion Stream:**
     - Watch reactions appearing in real-time
     - Each reaction shows emoji, label, and timestamp
     - Auto-scrolls to show latest

2. Generate more student reactions in the other tab:
   - Rapidly tap "🤔 Confused" 5 times
   - Tap "😵 Lost" 3 times
   - Tap "🧱 Need example" 4 times

3. Back to Professor Dashboard:
   - **Spike Alert should appear** (red/orange box at top)
   - Click "Show Details" to see emotion breakdown
   - Click "🤖 Get AI Insights" button

4. **Claude Analysis:**
   - Wait for loading spinner (~3-5 seconds)
   - Show the Claude Insights card with:
     - Confidence score badge
     - Expandable sections:
       - 🔍 Confusion Clusters (timeframe + likely cause)
       - 💬 Student Questions (phrased as students would ask)
       - 🧩 Misconceptions (possible student misunderstandings)
       - 💡 Example Suggestions (types, not actual examples)
   - Point out confidence scores on each insight
   - Show "Limitations" footer (data quality notes)

**Key Points:**
- Everything updates in real-time via WebSocket
- Professor sees patterns, not individual students
- Claude is an interpretation engine, NOT a decision-maker
- Every insight includes confidence scores
- Professor makes ALL teaching decisions

## Full Demo (10 minutes)

### Part 1: Setup and Student Experience (2 minutes)

1. **Homepage Tour:**
   - Open http://localhost:3000
   - Show session ID generation
   - Explain two interfaces: Student vs Professor
   - Click "Student View"

2. **Student View Deep Dive:**
   - Show all 6 emotion buttons with emojis
   - Read the instructions card
   - Demonstrate each button:
     - 😊 Got it - "I understand this"
     - 🤔 Confused - "I'm confused about this concept"
     - ⚡ Too fast - "Slow down, you're going too fast"
     - 🐌 Too slow - "This is too slow, I'm bored"
     - 😵 Lost thread - "I lost the main thread of the lecture"
     - 🧱 Need example - "I need a concrete example"
   - Point out tips section
   - Show mobile responsiveness (resize browser)

### Part 2: Professor Dashboard Overview (3 minutes)

1. **Open Professor Dashboard** (new tab or window)

2. **Header:**
   - "ClassSense Dashboard" title
   - Connection status indicator (green dot = connected)
   - Session info

3. **Stats Row:**
   - Total Reactions
   - Confusion Rate (percentage)
   - Spikes Detected
   - Active Students (estimated)

4. **Main Layout:**
   - Left: Confusion Graph + Emotion Stream
   - Right: AI Insights + Session Info

5. **Empty State:**
   - If no reactions yet, show "Waiting for Student Reactions" message
   - Student link sharing options

### Part 3: Real-Time Monitoring (2 minutes)

1. **Generate Normal Reactions:**
   - Switch to Student View
   - Tap "😊 Got it" 5 times (spread over 10 seconds)
   - Tap "🤔 Confused" 2 times
   - Tap "⚡ Too fast" 1 time

2. **Watch Dashboard Update:**
   - Switch to Professor Dashboard
   - See stats update immediately
   - Watch graph plot data points
   - Observe emotion stream filling up
   - Point out real-time updates (no page refresh)

3. **Connection Status:**
   - Show green "Connected" indicator
   - Explain WebSocket connection
   - Mention auto-reconnect feature

### Part 4: Spike Detection (2 minutes)

1. **Trigger a Spike:**
   - Switch to Student View
   - **Rapidly** tap in this order:
     - "🤔 Confused" × 6
     - "😵 Lost" × 4
     - "🧱 Need example" × 5
     - "⚡ Too fast" × 3
   - Do this within 20-30 seconds

2. **Observe Spike Detection:**
   - Switch to Professor Dashboard
   - **Spike Alert appears** at top:
     - Red/orange pulsing box
     - "⚠️ Confusion Spike Detected" header
     - Time range (MM:SS - MM:SS)
     - Confusion rate percentage (red, bold)
     - Affected students count
     - Severity (σ above baseline)
   - Click "Show Details":
     - Emotion breakdown chart
     - See which emotions dominated

3. **Explain Algorithm:**
   - Sliding window (30 seconds)
   - Statistical threshold (2σ above baseline)
   - Minimum 3 events required
   - Automatic deduplication

### Part 5: AI Analysis (3 minutes)

1. **Request Analysis (Option 1: Manual):**
   - Click "🤖 Get AI Insights" button on graph
   - Show loading spinner "Claude is analyzing patterns..."
   - Wait 3-5 seconds

2. **Request Analysis (Option 2: From Spike):**
   - Or click "🤖 Get AI Insights" in Spike Alert
   - Same loading process

3. **Explore Claude Insights Card:**

   **Header:**
   - "🤖 Claude Insights" title
   - Confidence score badge (color-coded)
   - Sample size info

   **Confusion Clusters:**
   - Expand section
   - Show timeframe badges
   - Read likely causes
   - Point out confidence scores

   **Student Questions:**
   - Expand section
   - Read questions (phrased as students would ask)
   - Show supporting signals
   - Emphasize: "This is what students might be thinking"

   **Misconceptions:**
   - Expand section
   - Read possible misconceptions
   - Show evidence from signal patterns
   - Point out confidence levels

   **Example Suggestions:**
   - Expand section
   - Show types: concrete, visual, analogy, counterexample
   - Read rationale for each
   - Emphasize: "Types of examples, not actual examples"

   **Limitations Footer:**
   - Scroll to bottom
   - Show data quality notes
   - Read limitations/caveats
   - Explain uncertainty markers

4. **Key Teaching Moments:**
   - "Claude is an interpretation engine, not a teacher"
   - "Notice every insight has a confidence score"
   - "The professor decides what to do with this information"
   - "Claude frames everything as observations, not instructions"
   - "No teaching content is generated"

### Part 6: Advanced Features (1 minute)

1. **Auto-Analysis Toggle:**
   - Show toggle switch in right sidebar
   - Turn it ON
   - Generate another spike
   - Watch analysis run automatically

2. **Caching:**
   - Click "Get AI Insights" again quickly
   - Notice instant response (cached)
   - Explain 5-minute cache window

3. **Session Management:**
   - Show Session Info card
   - Copy Session ID
   - Open Student View in new tab with same session
   - Show reactions appearing in both student tabs

## Demo Scenarios

### Scenario 1: Clear Lecture (No Confusion)
**Setup:** Generate mostly "😊 Got it" reactions

**What to Show:**
- Low confusion rate (~10%)
- Smooth, low graph line
- No spike alerts
- When analyzing: "High confidence that students understand"

**Teaching Moment:** "ClassSense confirms things are going well"

### Scenario 2: Gradual Confusion Build-Up
**Setup:** Start with "😊 Got it", gradually add more "🤔 Confused"

**What to Show:**
- Rising confusion graph
- No spike (gradual change)
- Analysis suggests: "Increasing confusion, but no sudden spike"

**Teaching Moment:** "Professor can see confusion building before it becomes critical"

### Scenario 3: Sudden Spike
**Setup:** Normal reactions, then burst of confusion emotions

**What to Show:**
- Flat graph, then sharp spike
- Spike Alert triggers
- Analysis pinpoints the timeframe
- Suggested student questions

**Teaching Moment:** "Spike detection identifies the exact moment students got lost"

### Scenario 4: Pacing Issues
**Setup:** Mix of "⚡ Too fast" and "🐌 Too slow"

**What to Show:**
- Analysis identifies pacing conflict
- Different student perspectives
- Confidence scores reflect mixed signals

**Teaching Moment:** "Different students have different needs - Claude notes this uncertainty"

## Troubleshooting During Demo

### No Reactions Appearing
- Check WebSocket connection status
- Refresh both tabs
- Verify backend is running
- Check browser console for errors

### Spike Not Triggering
- Need enough baseline data (5+ windows = ~2 minutes of reactions)
- Need significant confusion rate increase
- Need minimum 3 confusion events in window
- Try more rapid confusion reactions

### Claude Analysis Slow/Failing
- Check ANTHROPIC_API_KEY in backend .env
- Check backend console for API errors
- Rate limits may apply
- Try again (uses cache if recently analyzed)

### Graph Not Showing
- Need at least 1 reaction
- Check browser console
- Verify aggregated data endpoint works

## Key Messages to Emphasize

1. **Real-Time Feedback Loop:**
   - Students → Anonymous reactions → Live dashboard → Professor adjusts

2. **AI as Interpretation Engine:**
   - Claude interprets patterns, doesn't teach
   - Every insight includes confidence
   - Professor makes all decisions

3. **Privacy & Anonymity:**
   - No student identification
   - Pattern recognition, not surveillance
   - Encourages honest feedback

4. **Spike Detection:**
   - Automatic, statistical algorithm
   - Catches confusion before it spreads
   - Pinpoints exact timeframes

5. **Mobile-First Design:**
   - Works on any device
   - One-tap simplicity
   - No app installation needed

6. **Production-Ready:**
   - WebSocket for real-time updates
   - Smart caching reduces costs
   - Graceful error handling
   - Auto-reconnect

## Follow-Up Questions to Anticipate

**Q: How do you ensure student privacy?**
A: No login, no tracking, no student IDs. We only see aggregated patterns. Sessions are isolated by ID.

**Q: What if Claude is wrong?**
A: Every insight includes confidence scores. Claude explicitly marks uncertainty. Professor always makes the final decision.

**Q: Does this work for large classes?**
A: Yes! More reactions = better pattern detection. WebSocket scales well. SQLite handles thousands of reactions.

**Q: Can I use this with my LMS?**
A: Currently standalone, but API endpoints make integration possible. Export data as JSON.

**Q: How much does Claude cost?**
A: Depends on usage. Analysis cached for 5 minutes. Typical lecture = 5-10 API calls. ~$0.50-2.00 per session.

**Q: What about internet connectivity?**
A: WebSocket auto-reconnects. Frontend queues reactions if offline. Recovery is graceful.

**Q: Can students see each other's reactions?**
A: No. Only the professor sees aggregated data.

---

**End of Demo Script**

For more information, see README.md for setup instructions and API documentation.
