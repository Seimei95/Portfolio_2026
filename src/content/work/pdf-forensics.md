---
title: Telling which program made a PDF
line: Turns a PDF's raw bytes into a picture, then classifies whether Word, Google Docs or Python made it.
when: Mar 2026
role: Solo extension of a course codebase by Justin Del Vecchio
stack: Python, scikit-learn, XGBoost
areas: [Vision, Machine learning]
order: 4
demo: true
figure: bytes
link: { label: Code and report on GitHub, href: 'https://github.com/Seimei95/ForensicsDetective' }
---
## The problem

Metadata says which program made a PDF, and metadata is easy to fake. The structure of the bytes is harder to disguise. The starting codebase already classified byte pictures well. I wanted to know when it breaks.

## What I did

I added five kinds of damage (noise, JPEG compression, lower resolution, cropping and fewer grey levels), which grew the set to 5,364 images. I added XGBoost and k-NN next to the original SVM and linear models, trained on clean images only, and compared the models with McNemar's test.

## What happened

XGBoost scored 100% on clean images and 11% after a crop of 1 to 3%. The linear SGD model scored 99.4% on clean images and never fell below 73.6%. The most accurate model on clean data was the most fragile one.
