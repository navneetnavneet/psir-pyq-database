<div align="center">

<!-- Waving Header Banner -->
<img src="https://capsule-render.vercel.app/api?type=waving&color=0:0f172a,50:1d4ed8,100:0f172a&height=215&section=header&text=PSIR%20PYQ%20Archive&fontSize=46&fontColor=ffffff&fontAlignY=38&desc=Notion-Style%20Interactive%20UPSC%20CSE%20Mains%20Database%20(1995%E2%80%932026)&descAlignY=60&descSize=17&animation=fadeIn" width="100%" alt="PSIR PYQ Archive Banner" />

<br/>

<!-- Primary Action Buttons -->
<a href="https://navneetnavneet.github.io/psir-pyq-database/">
  <img src="https://img.shields.io/badge/Open_Live_Workspace-2563EB?style=for-the-badge&logo=notion&logoColor=white" alt="Open Live Workspace" height="38" />
</a>
&nbsp;&nbsp;
<a href="https://github.com/navneetnavneet/psir-pyq-database/blob/main/PSIR%20PYQ%20Database.csv">
  <img src="https://img.shields.io/badge/Browse_CSV_Dataset-1E293B?style=for-the-badge&logo=googlesheets&logoColor=white" alt="Browse CSV Dataset" height="38" />
</a>

<br/><br/>

<!-- Repository Badges -->
![UPSC CSE](https://img.shields.io/badge/UPSC_CSE-PSIR_Optional-0F172A?style=flat-square&logo=bookstack&logoColor=white)
![Coverage](https://img.shields.io/badge/Archive_Span-1995_%E2%80%93_2026_(32_Years)-2563EB?style=flat-square)
![Papers](https://img.shields.io/badge/Syllabus_Scope-Paper_1A_%7C_1B_%7C_2A_%7C_2B-0D9488?style=flat-square)
![Architecture](https://img.shields.io/badge/Stack-Vanilla_HTML%2FCSS%2FJS_(Zero_Build)-7C3AED?style=flat-square)
![Hosting](https://img.shields.io/badge/Deployed_On-GitHub_Pages-222222?style=flat-square&logo=github)

<br/>

<p align="center">
  <em>An editorial-grade, serverless Notion workspace in your browser for analyzing, filtering, and revising 32 years of UPSC Civil Services Mains Political Science &amp; International Relations questions.</em>
</p>

</div>

---

## 🎯 Why This Workspace Exists

Preparing for **PSIR Optional** requires spotting thematic continuities across decades—such as how questions on Rawlsian justice, Gramscian hegemony, Indian federalism, or India's neighborhood policy evolve across Mains cycles. 

Instead of scrolling through static PDFs or cluttered spreadsheets, **PSIR PYQ Archive** turns `PSIR PYQ Database.csv` into an instant, zero-backend web application on GitHub Pages with **editorial serif typography**, **Notion-calibrated multi-tag pills**, and **persistent local revision tracking**.

---

## ✨ Core Features

<table>
  <tr>
    <td width="50%" valign="top">
      <h3>🗂️ Multi-View Notion Interface</h3>
      <ul>
        <li><strong>Table View:</strong> Scannable multi-column ledger showing Year, Question Number, full question prompt, Paper, Topic/Subtopic tags, Word Limit, and Revision Status.</li>
        <li><strong>Grouped Sections (Board):</strong> Collapsible accordion lanes grouped dynamically by <em>Paper</em>, <em>Topic</em>, <em>Year</em>, or <em>Revision Status</em>.</li>
        <li><strong>Reading Cards (Gallery):</strong> Clean card layout designed for uninterrupted thematic reading and active recall.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>🔍 Instant Search &amp; Combinatorial Filters</h3>
      <ul>
        <li><strong>Live Full-Text Search:</strong> Press <kbd>/</kbd> from anywhere to search across questions, thinkers, scholars, concepts, years, and personal notes.</li>
        <li><strong>Interactive Multi-Tag Pills:</strong> Comma-separated <code>Topic</code>, <code>Subtopic</code>, and <code>Important Concepts</code> automatically render as clickable Notion badges.</li>
        <li><strong>Stacked Filtering:</strong> Combine <em>Paper</em>, <em>Topic</em>, <em>Subtopic</em>, <em>Year</em>, <em>Marks</em>, and <em>Status</em> filters simultaneously.</li>
      </ul>
    </td>
  </tr>
  <tr>
    <td width="50%" valign="top">
      <h3>📝 Side-Peek Drawer &amp; Study Tracker</h3>
      <ul>
        <li><strong>Slide-Over Question Inspector:</strong> Click any row or card to open a Notion-style Side-Peek panel; step between questions using <kbd>↑</kbd> / <kbd>↓</kbd>.</li>
        <li><strong>Status Workflow:</strong> Track every PYQ across four stages: <code>Not Started</code>, <code>Revised</code>, <code>Drafted Answer</code>, and <code>Mastered</code>.</li>
        <li><strong>Auto-Saved Notes &amp; JSON Export:</strong> Structure outlines, thinker citations, and Supreme Court cases in <code>localStorage</code> with one-click JSON backup.</li>
      </ul>
    </td>
    <td width="50%" valign="top">
      <h3>👁️ Readability-First Design</h3>
      <ul>
        <li><strong>Dual-Font Pairing:</strong> High-legibility <code>Newsreader</code> serif for long-form question prompts paired with crisp <code>Inter</code> sans-serif for metadata.</li>
        <li><strong>On-the-Fly Font Scaling:</strong> Adjust reading comfort anytime via <kbd>A-</kbd> / <kbd>A</kbd> / <kbd>A+</kbd> controls.</li>
        <li><strong>Light &amp; Dark Modes:</strong> Distraction-free dark theme with tuned contrast and soft Notion tag colors.</li>
      </ul>
    </td>
  </tr>
</table>

---

## 📚 Syllabus & Schema Coverage (1995–2026)

Every entry in `PSIR PYQ Database.csv` is indexed across **32 UPSC CSE Mains cycles (1995–2026)** and mapped to the four core syllabus divisions:

| Paper Code | Syllabus Division | CSV Schema Columns |
| :--- | :--- | :--- |
| **Paper 1-A** | Political Theory and Indian Political Thought | `Year` &bull; `Question Number` &bull; `Marks & Word Limit` |
| **Paper I-B** | Indian Government and Politics (IGP) | `Paper` &bull; `Question` |
| **Paper II-A** | Comparative Political Analysis &amp; International Politics | `Topic` *(multi-value tags)* |
| **Paper II-B** | India and the World | `Subtopic` *(multi-value tags)* &bull; `Important Concepts` |

---

## ⌨️ Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| <kbd>/</kbd> | Focus the instant search bar |
| <kbd>↑</kbd> / <kbd>↓</kbd> | Move to the previous or next question while the Side-Peek drawer is open |
| <kbd>Esc</kbd> | Close the active Side-Peek drawer |

---

## 🏗️ Repository Layout

```text
psir-pyq-database/
├── index.html              # Semantic layout, view switcher, filter bar & Side-Peek drawer
├── styles.css              # Editorial typography, Notion color tokens, dark theme & grid
├── app.js                  # RFC-4180 CSV parser, multi-tag engine, view renderer & localStorage sync
├── PSIR PYQ Database.csv   # Master UPSC CSE PSIR Mains dataset (1995–2026)
└── README.md               # Repository documentation