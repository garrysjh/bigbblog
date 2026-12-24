---
title: "Meta-Learning for Cold-Start Recommendations (FYP)"
description: "Final Year Project implementing and benchmarking Model-Agnostic Meta-Learning (MAML) and Memory-Augmented Meta-Optimization (MAMO) in PyTorch on MovieLens-32M to address cold-start recommendation."
role: "Undergraduate Researcher"
organization: "Nanyang Technological University (NTU)"
category: "research"
status: "shipped"
year: 2025
impact: "Reproducible PyTorch implementation and offline ranking evaluation pipeline (NDCG@10, Precision@K, Recall@K) on MovieLens-32M."
stack:
  - Python
  - PyTorch
  - Meta-Learning (MAML / MAMO)
  - Recommender Systems
  - MovieLens-32M
coverImage: "../../assets/images/projects/fyp-mamo-architecture.svg"
coverAlt: "PyTorch MAML and MAMO meta-learning recommender pipeline architecture from fyp-meta"
repoUrl: "https://github.com/garrysjh/fyp-meta"
paperUrl: "https://dr.ntu.edu.sg/entities/publication/bf2d1790-7e69-4361-943f-e85c6d6cb893"
order: 3
---

## Overview

Collaborative filtering models struggle when recommending items to new users or items with very few interactions (the cold-start problem). For my Final Year Project at NTU, I implemented and evaluated gradient-based meta-learning algorithms—**MAML** (Model-Agnostic Meta-Learning) and **MAMO** (Memory-Augmented Meta-Optimization)—to rapidly adapt recommendation weights from only a handful of user interactions.

## My Responsibilities

- **Data Pipeline (`data_preparation.py`):** Built preprocessing pipelines to structure the **MovieLens-32M** dataset into episodic meta-learning support/query tasks simulating cold-start users.
- **Model Implementation (`maml.py`, `mamo.py`):** Implemented `MAMLRecommender` (`nn.Embedding(n_items, 50)` + 3-layer MLP with a manual functional forward pass `forward_with_params` and `torch.autograd.grad(..., create_graph=True)` for second-order meta-gradients) and `MAMORecommender` (`hidden_dim=200`, `memory_size=200`, fusing mean support-set `task_embedding` memory outputs with MAML predictions), serialized to `maml_recommender.pth` and `mamo_recommender.pth`.
- **Offline Ranking Evaluation (`evaluation.py`, `evaluate_mamo.py`):** Built a standardized evaluation suite computing **NDCG@10**, **Precision@K**, and **Recall@K** across cold-start test tasks.

## Architecture & Key Decisions

1. **Task-episodic framing over global batching:** Modeling each user as a distinct meta-learning task (support set for few-shot local adaptation, query set for meta-gradient update) directly mirrors real-world cold-start onboarding.
2. **Comparing MAML vs. MAMO:** MAML relies on a single shared global initialization, which can underfit diverse user preference clusters; evaluating MAMO's feature- and task-specific memory matrices tested whether personalized parameter initializations improve top-K ranking quality.
3. **Decoupled training & evaluation scripts:** Separating preprocessing, training, and metric evaluation enabled reproducible ablations without re-running expensive MovieLens-32M data preparation.

## Outcomes

- Published the full Final Year Project dissertation (_Meta learning for recommender systems_) on [DR-NTU](https://dr.ntu.edu.sg/entities/publication/bf2d1790-7e69-4361-943f-e85c6d6cb893).
- Delivered a clean, reproducible PyTorch codebase implementing both MAML and MAMO on MovieLens-32M with standardized top-K ranking metrics.
