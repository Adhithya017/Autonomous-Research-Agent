# 🤖 Autonomous Research Agent

> Type any topic → AI searches the web, analyzes articles, and generates a full professional research report with citations — completely autonomously in under 2 minutes.

![Tech Stack](https://img.shields.io/badge/React.js-20232A?style=for-the-badge&logo=react&logoColor=61DAFB)
![Spring Boot](https://img.shields.io/badge/Spring_Boot-6DB33F?style=for-the-badge&logo=spring-boot&logoColor=white)
![MySQL](https://img.shields.io/badge/MySQL-00758F?style=for-the-badge&logo=mysql&logoColor=white)
![Groq](https://img.shields.io/badge/Groq_AI-F55036?style=for-the-badge&logo=groq&logoColor=white)

---

## 📌 What It Does

1. **User enters a research topic** (e.g. "Impact of AI on Healthcare 2025")
2. **Agent searches the web** using Tavily API — finds top 5 relevant sources
3. **AI reads and analyzes** every article using Groq Llama 3.3 70B
4. **Generates a structured report** with Executive Summary, Key Findings, Analysis, and Conclusion
5. **Streams live agent steps** to the dashboard in real time via SSE
6. **Saves everything** to MySQL — sessions, steps, reports, and citations

---

## 🛠 Tech Stack

| Layer | Technology |
|-------|-----------|
| Frontend | React.js, Tailwind CSS, Axios |
| Backend | Java, Spring Boot, Spring Data JPA |
| Database | MySQL, Hibernate ORM |
| AI Model | Groq API (Llama 3.3 70B) |
| Web Search | Tavily Search API |
| Real-time | Server-Sent Events (SSE) |
| Build Tools | Maven, npm |

---

## ✨ Features

- 🔍 **Autonomous Web Search** — searches and reads multiple real web sources
- 🧠 **AI-Powered Analysis** — Groq Llama 3.3 70B synthesizes all content
- 📡 **Live Streaming Dashboard** — watch agent steps stream in real time via SSE
- 📝 **Structured Report Generation** — Executive Summary, Key Findings, Detailed Analysis, Conclusion
- 📚 **Auto Citations** — all source URLs included in final report
- 💾 **MySQL Persistence** — all sessions, steps, and reports saved to database

---

## 🗄 Database Schema

```
research_sessions   → tracks each research job (id, topic, status, timestamps)
search_results      → stores web search results (url, title, snippet)
agent_steps         → logs every agent action in real time
reports             → stores final generated markdown report
citations           → all source links cited in the report
```

---

## 🚀 Getting Started

### Prerequisites

- Java 17+
- Maven 3.x
- Node.js 18+
- MySQL 8.x

### 1. Clone the Repository

```bash
git clone https://github.com/yourusername/autonomous-research-agent.git
cd autonomous-research-agent
```

### 2. Create MySQL Database

```sql
CREATE DATABASE research_agent_db;
```

### 3. Configure API Keys

Open `backend/src/main/resources/application.properties` and fill in:

```properties
spring.datasource.password=YOUR_MYSQL_PASSWORD
groq.api.key=YOUR_GROQ_API_KEY
tavily.api.key=YOUR_TAVILY_API_KEY
```

**Get free API keys:**
- Groq → [console.groq.com](https://console.groq.com) — 100% Free
- Tavily → [app.tavily.com](https://app.tavily.com) — 1000 searches/month free

### 4. Start the Backend

```bash
cd backend
mvn spring-boot:run
```

Wait for: `Started AutonomousResearchAgentApplication` (~15 seconds)

### 5. Start the Frontend

```bash
cd frontend
npm install
npm run dev
```

### 6. Open the App

Go to [http://localhost:3000](http://localhost:3000)

---

## 📸 Screenshots

> Homepage


> Live Agent Dashboard


> Final Research Report


---

## 📁 Project Structure

```
autonomous-research-agent/
├── backend/
│   └── src/main/java/com/research/
│       ├── controller/         → REST API endpoints
│       ├── service/            → Agent logic, Claude & Tavily clients
│       ├── entity/             → JPA entities (Session, Report, etc.)
│       ├── repository/         → Spring Data JPA repositories
│       └── config/             → CORS, Async config
├── frontend/
│   └── src/
│       ├── pages/              → HomePage, DashboardPage, ReportPage
│       ├── components/         → UI components
│       └── api/                → Axios API service
└── README.md
```

---

## 🔗 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/research/start` | Start a new research session |
| GET | `/api/research/{id}/status` | Get session status + agent steps |
| GET | `/api/research/{id}/report` | Get final report + citations |
| GET | `/api/research/{id}/stream` | SSE stream of live agent steps |

---

## 🙋‍♂️ Author

**Adithya**
- LinkedIn: [linkedin.com/in/yourprofile](www.linkedin.com/in/adithyaacharya-)


---

⭐ If you found this project useful, give it a star!
