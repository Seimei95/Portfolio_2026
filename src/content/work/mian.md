---
title: Mian, a private notes summarizer
line: Summarizes PDF notes on your own computer, with no internet connection.
when: Jun to Jul 2025
role: Solo
stack: Python, PyMuPDF, scikit-learn, FastAPI, BART
areas: [Machine learning, Software]
order: 8
demo: true
figure: summary
link: { label: Code on GitHub, href: 'https://github.com/Seimei95/Mian-your-personal-notes-summarizer' }
---
## The problem

Students paste private notes into online tools to get a summary. I wanted one that keeps the file on the machine.

## What I built

Mian reads a PDF, cleans the text, and summarizes one page or the whole document. The quick mode picks the strongest sentences by TF-IDF. A second mode sends the text to a BART model behind a small local FastAPI service, which writes a new summary.
