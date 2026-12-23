---
title: Finding copied regions in photos
line: Detects copy-move forgery, where part of a photo is pasted over another part of the same photo.
when: Feb to May 2025
role: Team lead, team of 4
stack: Python, TensorFlow, VGG-16, DBSCAN, OpenCV
areas: [Vision, Machine learning]
order: 7
link: { label: A later web version on GitHub, href: 'https://github.com/Seimei95/Alan' }
---
## The problem

A copy-move forgery uses pixels from the photo itself, so lighting and grain match. It is hard to see by eye.

## What I did

I led four people through our final-year project. A pretrained VGG-16 extracts features, DBSCAN groups regions that look alike, and the output draws boxes around the suspect areas. I automated the feature extraction, which cut training time by 30%.

## What happened

The pipeline reached 93% test accuracy on MICC-F220, 15% higher than our classical-vision baseline. The later web version wraps the idea in a Flask and Next.js app where you upload an image.
