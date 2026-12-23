---
title: A neural network with no framework
line: One hidden layer in plain NumPy, with hand-written backpropagation, that tells even digits from odd ones.
when: Mar to Apr 2026
role: Solo
stack: NumPy, PyTorch
areas: [Vision, Machine learning]
order: 5
demo: true
figure: parity
link: { label: Code on GitHub, href: 'https://github.com/Seimei95/Genshi-MNIST' }
---
## Why build it by hand

A framework hides the part I wanted to understand. I wrote the forward pass, the loss, every gradient and the update step myself, then checked the gradients numerically by nudging one weight at a time.

## What changed the result

The first version reached 91.86% on the test set. Xavier initialization and the Adam optimizer took it to 98.15%. I also built a convolutional version in PyTorch. The repository holds the first stage, and the demo above runs that stage with a higher learning rate.
