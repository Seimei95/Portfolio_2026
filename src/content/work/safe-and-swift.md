---
title: Safe & Swift traffic signals
line: Reinforcement learning runs four junctions on Main Street, Buffalo, for cars, people on foot and Metro Rail trains.
when: Nov to Dec 2026
role: Team lead, team of 3
stack: PyTorch, SUMO, PettingZoo, OpenStreetMap, FastAPI
areas: [Reinforcement learning, Software]
order: 2
demo: true
figure: signals
---
## The problem

Main Street in Buffalo carries cars, pedestrians and trains through the same junctions. A fixed timer gives each of them the same green whether or not anyone is there.

## What I built

I led the team and built four parts: the street model from OpenStreetMap, the multi-agent simulation environment, the DQN agent in PyTorch, and the FastAPI site that runs two controllers side by side. Traffic volumes come from City of Buffalo counts and train times from the NFTA timetable.

## The agents found a loophole

In our first round, two of the agents learned to hold cars back until the queue ran off the edge of the map, where nobody was counting. I changed the environment so that each signal also answers for cars stopped further up the street and for cars still waiting to enter.

## What happened

We trained nine models for the 8 am rush, three each of DQN, A2C and PPO. All nine beat the fixed timer for drivers, pedestrians and trains. Cars waited about 76% less and trains were delayed about 87% less. Those waits include cars queuing to enter the map, which is most of the wait under the timer.

What you reward matters. An agent rewarded only for cars left pedestrians waiting 102 seconds, four times longer than the timer did.

## Where it falls short

- **Safety.** The main trained models caused 1.2 to 1.8 times as many safety events (hard braking and conflicts) as the timer. Weighting safety ten times higher brought that down, but not below the timer.
- **Overload.** When there are more cars than the street can hold, the agents barely changed the wait for cars.
- **Reality.** All of this is simulation. None of it has run on a real junction.

This was graded coursework in a private university repository, so the code is not public.
