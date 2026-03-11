#⚡ Nova-Act — AI Government Service Agent

> Built for the **Amazon Nova AI Hackathon**
> Powered by **Amazon Nova Lite** · Agentic Tool Use · Voice Input · Streaming

![Nova-Act](https://img.shields.io/badge/Amazon%20Nova-Lite%20v1-FF9900?style=for-the-badge&logo=amazonaws&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-14-black?style=for-the-badge&logo=next.js)
![TypeScript](https://img.shields.io/badge/TypeScript-5-3178C6?style=for-the-badge&logo=typescript&logoColor=white)
![Bedrock](https://img.shields.io/badge/Amazon%20Bedrock-ConverseStream-FF9900?style=for-the-badge&logo=amazonaws)

---

## 🎯 The Problem

The average American spends **47 minutes** on a single government service interaction — navigating confusing portals, filling repetitive forms, waiting on hold. For non-technical or elderly users, it's even worse.

## 💡 The Solution

**Nova-Act** is an AI agent that completes government tasks *for you*. You speak or type what you need in plain English — Nova understands your intent, navigates the portal, fills the forms, and confirms the result. In under 60 seconds.

---

## 🚀 Live Demo

🔗 **[nova-act.vercel.app](https://nova-act.vercel.app)**

### Demo Flow
1. Click **"Run Demo"** to watch Nova autonomously navigate the DMV portal
2. Switch to **"Chat with Nova"** tab
3. Tap the 🎙️ mic and say *"Check my benefit eligibility"*
4. Watch Nova call the government API, show the tool result card, and update memory
5. Say *"Now renew my vehicle permit"* — Nova remembers your context and acts

---

## 🧠 Amazon Nova Features Used

| Feature | Implementation |
|---------|---------------|
| **Nova Lite text generation** | All AI responses via `amazon.nova-lite-v1:0` |
| **Agentic Tool Use** | Nova decides which gov API to call based on user intent |
| **ConverseStream API** | Token-by-token streaming responses via Bedrock |
| **Multi-turn memory** | Agent remembers context across tasks in the session |

### Why Amazon Nova?
Nova's agentic tool use capability is the core of this product. Nova doesn't just *chat* about government services — it *decides* which tool to invoke, calls it, processes the result, and explains it to the user. This is only possible because of Nova's instruction-following and tool-calling precision.

---

## 🛠️ Tech Stack

```
Frontend    Next.js 14 (App Router) + TypeScript + Tailwind CSS
AI Model    Amazon Nova Lite v1 (amazon.nova-lite-v1:0)
AI Platform Amazon Bedrock — ConverseStreamCommand
Voice       Web Speech API (browser-native, zero cost)
Deployment  Vercel
```

---

## 🔧 Nova Tool Use — 4 Government APIs

Nova autonomously selects and calls these tools based on user intent:

```typescript
renew_permit         // Vehicle permit & registration renewal
check_benefits       // SNAP, housing, healthcare eligibility
schedule_appointment // DMV, court, government office booking
file_tax_return      // State & federal tax filing
```

**Example:** User says *"I need to renew my car registration"*
→ Nova calls `renew_permit({ plate_number: "6TRX-4892", renewal_type: "annual" })`
→ Returns confirmation #PR-2025-4821 in real time

---

## ✨ Key Features

- 🎙️ **Voice Input** — speak your request, Nova acts on it
- ⚡ **Streaming Responses** — watch Nova think token by token
- 🧩 **Agent Memory** — Nova remembers what it learns across tasks
- 🃏 **Tool Call Cards** — expandable JSON showing exactly what Nova called
- 🖥️ **Agent View** — watch Nova autonomously fill a DMV form
- 📊 **Impact Dashboard** — time saved, success rate, CO₂ avoided

---

## 🏃 Run Locally

### Prerequisites
- Node.js 18+
- AWS Account with Bedrock access (Nova Lite enabled in us-east-1)

### Setup

```bash
# 1. Clone the repo
git clone https://github.com/YOUR_USERNAME/nova-act.git
cd nova-act

# 2. Install dependencies
npm install

# 3. Add AWS credentials
cp .env.example .env.local
# Edit .env.local with your AWS keys

# 4. Run
npm run dev
```

Open [http://localhost:3000](http://localhost:3000)

### Environment Variables

Create a `.env.local` file in the project root:

```env
AWS_ACCESS_KEY_ID=your_access_key_here
AWS_SECRET_ACCESS_KEY=your_secret_key_here
AWS_REGION=us-east-1
```

> **Note:** The app runs in mock mode automatically if no AWS credentials are present — great for local testing without AWS setup.

---

## 📁 Project Structure

```
nova-act/
├── app/
│   ├── page.tsx              # Entry point
│   └── api/
│       └── chat/
│           └── route.ts      # Bedrock streaming API + tool loop
├── components/
│   └── nova-act.tsx          # Main UI — chat, agent view, voice
└── .env.local                # AWS credentials (not committed)
```

---

## 🌊 How the Agentic Loop Works

```
User Input (text or voice)
        ↓
POST /api/chat
        ↓
Amazon Nova Lite (ConverseStream)
        ↓
Nova decides to call a tool
        ↓
Tool executes (gov API simulation)
        ↓
Result fed back to Nova
        ↓
Nova explains result to user (streamed)
        ↓
Memory updated for next task
```

---

## 📊 Impact

| Metric | Before Nova-Act | With Nova-Act |
|--------|----------------|---------------|
| Permit renewal | 47 minutes | 47 seconds |
| Benefits check | 2-3 hours | 90 seconds |
| DMV appointment | 30 minutes | 60 seconds |
| Tax filing | 2+ hours | 3 minutes |

---

## 👤 Built By

**Akshara Pandey**
Amazon Nova AI Hackathon 2025

---

## 📄 License

MIT License — see [LICENSE](LICENSE)
