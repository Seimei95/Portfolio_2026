---
title: Forecasting pedestrians for a robot
line: Finds real people in city-walking video, places them in 3D in metres, and predicts where they will be three seconds later.
when: Aug 2026 to present
role: Graduate student researcher, SAIR Lab, University at Buffalo
stack: Python, YOLO26x, Depth Anything 3, Slurm, Apptainer
areas: [Vision, Machine learning]
order: 1
figure: distance
link: { label: The CityWalker paper this builds on (by its NYU authors), href: 'https://arxiv.org/abs/2411.17820' }
---
## The problem

A robot on a sidewalk has to plan around people who are still moving. CityWalker, a project from NYU, learns navigation from thousands of hours of walking video. In Prof. Chen Wang's lab I work on the people in those videos: who is there, how far away they are, and where they are going.

## What I did

I directed and ran the pipeline end to end on UB's GPU cluster. YOLO26x finds and tracks people, Depth Anything 3 gives metric depth, and each track becomes a path on the ground in metres. I reviewed the rendered output clip by clip, caught errors such as forecast lines drawn in the wrong place, and set the next steps.

## The headache: people on billboards

The detector counted faces on ads as pedestrians. A robot should not yield to a poster. Three checks now remove them: 2D rules, a 3D check, and a test for pictures that never move. Across 161,816 detected boxes, 2.14% were removed as ads.

## Where it stands

All 200 two-minute clips finished with no failed jobs. A constant-velocity forecast beat the standing-still guess in 171 of them. That number is the bar a learned model has to clear next.
