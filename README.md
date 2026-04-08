# One-Geo: Deep Geological Intelligence Platform

![Status](https://img.shields.io/badge/Status-Production%20Ready-success?style=for-the-badge)
![Tech Stack](https://img.shields.io/badge/Stack-Next.js_15_|_AWS_|_Gemini_AI_|_MongoDB-blue?style=for-the-badge)
![License](https://img.shields.io/badge/License-MIT-purple?style=for-the-badge)

**One-Geo** is a cloud-native SaaS platform that revolutionizes well log analysis using Generative AI. It transforms raw `.LAS` (Log ASCII Standard) data into actionable geological insights, enabling instant lithology identification, kick detection, and formation evaluation.

---

## 📺 Demo Video
[**Click Here to Watch the Demo**](https://youtu.be/n13Xh4UK-kI)

## 📸 Interface Preview

### 1. The Dashboard & Authentication
*Secure access with Clerk Authentication, ensuring your proprietary data remains safe.*
![SignIn Screen](./screenshots/signin.png)

### 2. Interactive Visualization
*High-performance D3.js plotting with millisecond-latency zooming and track toggling.*
![Visualization](./screenshots/visualizer.png)

### 3. AI Geologist (Context-Aware Chat)
*Ask complex questions about specific depth zones and get expert-level analysis.*
![AI Analysis](./screenshots/chatbot_result.png)
*(AI interpreting the well log data to identify lithologies and potential hazards)*

---

## 🚀 Core Features

### 🤖 Context-Aware AI Geologist
Unlike generic chatbots, One-Geo is **depth-aware**. When you ask a question, the routing engine:
1.  **Slices** the exact relevant data rows from the LAS file.
2.  **Contextualizes** the data with unit conversions and curve mnemonics.
3.  **Feeds** the optimized payload to **Google Gemini Flash 1.5**.
4.  **Guards** the output with strict system prompts to ensure domain accuracy.

### 📊 Enterprise-Grade Visualization
*   **Server-Side Parsing**: Handles 20MB+ LAS files (30,000 ft+) by offloading parsing to Node.js streams, ensuring the UI never freezes.
*   **Smart Downsampling**: Visualization engine adapts resolution based on zoom level for 60fps performance.
*   **Dynamic Tracks**: Instantly toggle Gamma Ray (GR), Resistivity (RES), and Neutron/Density (NPHI/RHOB) tracks.

### 🛡️ Bank-Level Security
*   **Authentication**: Secured by **Clerk** (SOC2 Compliant) with Middleware edge protection.
*   **Data Sovereignty**: Raw geological data is streamed directly to **AWS S3** (Private Buckets) and never stored on the application server.
*   **Metadata Indexing**: High-speed lookup of Well Names, UWI, and Curve data via **MongoDB Atlas**.

---

## 🏗️ System Architecture

One-Geo employs a **Hybrid Cloud Architecture** to balance performance (Edge) and computational power (Serverless).

```mermaid
graph TD
    User[Geologist] -->|HTTPS| CDN[Next.js Edge]
    
    subgraph "Frontend Layer (Client)"
        CDN --> UI[React UI]
        UI --> Plot[D3.js Visualizer]
        UI --> Chat[AI Chatbot]
    end

    subgraph "Secure Backend (Serverless)"
        UI -->|API| Auth[Clerk Middleware]
        Auth --> API[Next.js API Routes]
        
        API -->|Stream| Parser[Node.js LAS Parser]
        Parser -->|Raw Binary| S3[AWS S3 Bucket]
        Parser -->|Metadata| Mongo[MongoDB Atlas]
        
        Chat -->|Context| Gemini[Google Gemini 1.5]
    end
```

### Data Flow
1.  **Ingest**: User creates a signed upload session.
2.  **Stream**: File is piped directly to AWS S3.
3.  **Index**: Headers are parsed and stored in MongoDB.
4.  **Analyze**: On query, specific byte-ranges are fetched from S3, decoded, and sent to LLM.

---

## 🛠️ Tech Stack

| Component | Technology | Version | Usage |
|-----------|------------|---------|-------|
| **Frontend** | Next.js | 15.1 | App Router, Server Components |
| **Language** | TypeScript | 5.0 | Strict Type Safety |
| **Database** | MongoDB | 8.0 | Metadata & Indexing |
| **Storage** | AWS S3 | SDK v3 | Raw File Storage |
| **AI Model** | Gemini | Flash 1.5 | Reasoning Engine |
| **Auth** | Clerk | Latest | Session Management |
| **Styling** | Tailwind | 3.4 | Responsive Design |

---

## ⚡ Getting Started

### Prerequisites
*   Node.js v18+
*   MongoDB Atlas URI
*   AWS S3 Bucket Credentials
*   Google AI Studio Key
*   Clerk Publishable Keys

### Installation

1.  **Clone the Repository**
    ```bash
    git clone https://github.com/your-username/one-geo.git
    cd one-geo
    ```

2.  **Install Dependencies**
    ```bash
    npm install
    ```

3.  **Environment Setup**
    Create `.env.local`:
    ```env
    # Core
    MONGODB_URI=mongodb+srv://...
    GEMINI_API_KEY=AIza...

    # AWS S3
    AWS_ACCESS_KEY_ID=...
    AWS_SECRET_ACCESS_KEY=...
    AWS_REGION=us-east-1
    AWS_S3_BUCKET_NAME=one-geo-logs

    # Authentication (Clerk)
    NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=pk_test_...
    CLERK_SECRET_KEY=sk_test_...
    ```

4.  **Run Locally**
    ```bash
    npm run dev
    ```
    Visit `http://localhost:3000`.

---

## 🤝 Contributing

We welcome contributions from geoscientists and developers!
1.  Fork the repo.
2.  Create a feature branch (`git checkout -b feature/seismic-viz`).
3.  Commit changes.
4.  Open a Pull Request.

---

## 📄 License

Distributed under the MIT License. See `LICENSE` for more information.
