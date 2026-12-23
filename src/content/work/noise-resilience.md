---
title: Which features survive a bad sensor
line: 33 activity-recognition pipelines, trained on clean phone data and tested on damaged data.
when: Fall 2026
role: Team of 3
stack: Python, NumPy, SciPy, scikit-learn
areas: [Machine learning]
order: 3
demo: true
figure: noise
link: { label: Code and report on GitHub, href: 'https://github.com/Seimei95/IPR-Final-Project' }
---
## The question

Phones recognize walking, sitting or climbing stairs from motion sensors. Models are tested on clean lab recordings, then used on sensors that get noisy or drop out. We asked whether shrinking the features first protects a model or hurts it.

## What we built

PCA and LDA from scratch in NumPy and SciPy, checked against scikit-learn, and a sweep of 33 pipelines over three kinds of damage. The dataset has 10,299 windows from 30 people, split so that nobody appears in both training and testing. There are 28 unit tests, and repeat runs give identical files.

## What we found

LDA was the most accurate method on clean data, at 96.5%, and among the worst under noise. It leans on directions where clean data barely varies, and noise fills exactly those. Running PCA down to 100 dimensions first removes them. That version still scored about 92% at 50% noise.

Clean validation scores could not tell the two apart. You only see the difference if you test on damaged data. No method protected against dead channels.
