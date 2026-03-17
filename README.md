# 📓 Darkwritr

<p align="center">
  <img src="res/cover.png" alt="Darkwritr Cover" width="800">
</p>

### *Take notes the way you want.*

**Darkwritr** is a privacy-first, offline-ready, distraction-free markdown note-taking environment designed for deep work and immersive writing. It combines the power of a rich text editor with local AI assistance and deep writing analytics—all while ensuring your data never leaves your device.

---

## ✨ Key Features

### 🖋️ Just Start Typing
Unleash the power of a rich editor built on **TipTap**, supporting advanced formatting, headings, task lists, links, images, and more.

### 🖌️ Make It Yours
Choose from custom themes or create your own. Change default styles, pick your favorite fonts, and add cover images to your notes.

### 🔒 Open & Private
Your source code is yours. Darkwritr does not collect any data. All notes are stored locally in a high-performance SQLite database via TypeORM.

### 🤖 Local AI Writing Assistant
Privacy-focused writing assistance powered by **ONNX Runtime**:
*   **Grammar Checking**: Instant suggestions.
*   **Paraphrasing**: Rewrite for clarity and flow.
*   **Summarization**: Concise content overviews.
*   **Expansion**: Turn brief ideas into detailed text.

### 🎯 Immersive Writing Suite
*   **Focus Mode**: Clear the UI for deep concentration.
*   **Typewriter Mode**: Vertically centered cursor for natural flow.
*   **Pomodoro Timer**: Integrated work/break cycles.

### 📊 Real-Time Analytics
Monitor your writing with a non-intrusive HUD:
*   **Readability Scores**: Flesch-Kincaid & Reading Ease.
*   **Live Metrics**: Word count, character count, and reading time estimation.
*   **Progress Tracking**: Daily/Weekly word count visualization.

---

## 🛠️ Tech Stack

*   **Runtime**: [Electron](https://www.electronjs.org/)
*   **Frontend**: React 19, Vite, TypeScript
*   **Editor**: TipTap (ProseMirror)
*   **Styling**: Tailwind CSS 4, Radix UI, Lucide React
*   **Database**: Better-SQLite3, TypeORM
*   **State**: Zustand
*   **AI**: ONNX Runtime (Offline-first)

---

## 🚀 Future Vision: Mind-Thought Topology

Darkwritr is evolving. Future releases will integrate a **Qwen3.5 9b Opus Distilled** model featuring a **Mind-Thought Topology**. This will track your notes in real-time, expanding them through deep-reasoning LLMs to provide proactive context and structural suggestions without breaking your flow.

---

## 👨‍💻 Development

### Setup
```bash
# Install dependencies
pnpm install

# Build the application
pnpm build
```

### Running in Dev Mode
```bash
# Unified start for all components
pnpm start
```

## 📜 License
Darkwritr is free and open source, licensed under the **GNU Affero General Public License, version 3**.

---
<p align="center">
  Built with ❤️ by <a href="https://github.com/FerrariKazu">FerrariKazu</a>
</p>
