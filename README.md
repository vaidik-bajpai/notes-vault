# ExamVault 📚

A collaborative lecture slide notes platform built for competitive exam preparation. Designed to extract and translate bilingual (Hindi + English) lecture slides into structured English study notes, featuring in-place Markdown/LaTeX editing and side-by-side slide verification.

---

## ✨ Features

- **Side-by-Side Verification Workspace**: Inspect the original slide PDF on the left pane while editing your structured notes on the right pane.
- **Handwritten Notes Support**: Dedicated `+ Add Handwritten Note` callout insertion tool so you can quickly capture any cursive or faint teacher handwriting the LLM might miss.
- **Multimodal AI Extraction**: Sends PDF slides directly to **Gemini 1.5 Flash**, translating Hindi explanations into English, preserving LaTeX formulas (`$...$`), tables, and bullet points.
- **Direct-to-R2 Uploads**: Uploads slide PDFs straight from browser to **Cloudflare R2** via presigned URLs (10 GB free storage, zero egress fees, avoids server size limits).
- **In-Place Markdown Editor**: Full formatting toolbar (LaTeX math, tables, headers, code, bullet lists) with auto-save and Markdown export.
- **Role-Based Access Control**:
  - **Admin**: Create/delete folders, upload slide PDFs, trigger AI extraction, edit notes in-place.
  - **Read-Only (Viewer)**: Browse folders, read formatted notes, toggle previews, and download both original slide PDFs and exported notes.

---

## 🛠️ Tech Stack & Free-Tier Services

| Service | Purpose | Free Tier |
| :--- | :--- | :--- |
| **Next.js 16 + Tailwind** | Fullstack web app | Free on Vercel |
| **Supabase** | PostgreSQL database + Auth + RLS | 500 MB DB + free Auth |
| **Cloudflare R2** | PDF slide storage (S3-compatible) | 10 GB free, 0 egress fees |
| **Google Gemini API** | Multimodal PDF extraction & translation | Free tier via Google AI Studio |

---

## 🚀 Quick Setup Guide

### 1. Configure `.env.local`
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Fill in your free API keys:
1. **Supabase**:
   - Create a free project at [supabase.com](https://supabase.com).
   - In your Supabase SQL Editor, run the script provided in `supabase/schema.sql`.
   - Copy `Project URL`, `anon public key`, and `service_role key` from **Project Settings $\rightarrow$ API**.
2. **Cloudflare R2**:
   - In Cloudflare Dashboard, go to **R2 $\rightarrow$ Create Bucket** (e.g., `lecture-slides`).
   - Click **Manage R2 API Tokens $\rightarrow$ Create Token** (Object Read & Write permission).
   - Copy `Account ID`, `Access Key ID`, and `Secret Access Key`.
3. **Google Gemini API**:
   - Get a free API key at [Google AI Studio](https://aistudio.google.com/).

### 2. Run Locally
```bash
npm install
npm run dev
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## 👥 Switching Roles (Admin vs. Read-Only Buddy)
Click the **Role Badge** (top left) or **Account** button (bottom left) in the sidebar to switch between:
- **Admin**: Full editing, uploading, and folder creation capabilities.
- **Viewer**: Read-only study mode for your friend.
