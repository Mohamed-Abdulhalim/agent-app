# Agent

My personal AI agent, as an Android app.

I already had the agent running as a Telegram bot on my self-hosted n8n: a morning brief, live money rates, inbox triage, long-term memory and scheduled reminders. Telegram is great for notifications, but a chat window is a poor place to look at numbers or manage a list. So I built this app as the dashboard side of the same agent. It uses the same brain, memories and reminders as the bot, just with real screens.

## What it does

- **Today**: P2P USDT price vs the official rate, my salary and holdings in EGP, gold per gram, weather with a "dress heavier or lighter" call, what's coming up, unread mail and fresh remote roles.
- **Chat**: talk to the agent. It calls live tools (rates, weather, Gmail search, jobs) and can save memories or set reminders while you talk.
- **Reminders**: monthly, weekly, daily or one-time reminders, with a "Paid" button. The actual nudges still arrive on Telegram.
- **Memory**: everything the agent knows about me, grouped by topic. Add or delete facts.

## How it's built

- Expo (React Native) app, built into an APK by GitHub Actions on every push to `main`. The APK is attached to the `latest` release.
- The backend is an n8n workflow (App API) with one webhook protected by a header key. It runs a Groq model through an n8n AI Agent with tools, and stores memories, reminders and chat history in n8n Data Tables.
- The key is stored encrypted on the phone (expo-secure-store) and never lives in this repo.

## Setup

1. Install `agent.apk` from the latest release.
2. Open Settings, keep the default URL (or point it at your own App API webhook) and paste the app key.
3. Tap Save and test.
