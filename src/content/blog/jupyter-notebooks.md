---
author: Garry Shi
pubDatetime: 2024-03-18T14:05:00Z
title: Collaboration Patterns with Jupyter Notebooks
slug: jupyter
featured: false
draft: false
tags:
  - software
  - learning
  - jupyter

description: Practical trade-offs of collaborating on Jupyter notebooks—from messy Git diffs to self-hosted JupyterHub on Kubernetes and internal platforms like Meta's Bento.
---

## Introduction

[Jupyter notebooks](https://docs.jupyter.org/en/latest/) (`.ipynb` files) bundle code cells, rendered outputs, and execution metadata into a single JSON file. They are mostly used with Python, though kernels exist for Julia, R, and others, and most people interact with them through JupyterLab in the browser.

They shine for exploratory work: tweaking model hyperparameters, inspecting a messy dataset, or plotting quick diagnostics without re-running an entire pipeline from scratch. Large data organizations even build entire internal platforms around them—Meta runs [Bento](https://engineering.fb.com/2023/08/29/security/scheduling-jupyter-notebooks-meta/) to manage and schedule notebooks internally, and [Netflix](https://netflixtechblog.com/scheduling-notebooks-348e6c14cfd6) built its own notebook scheduling infrastructure years ago.

![Bento's System Architecture](@assets/images/jupyter/bento.webp)
_Bento's system architecture from [Meta Engineering](https://engineering.fb.com/2023/08/29/security/scheduling-jupyter-notebooks-meta/)_

Where notebooks get messy is collaboration. Because code, execution counts, and base64-encoded chart outputs all live inside one JSON blob, the right collaboration setup depends heavily on whether a notebook is a throwaway experiment or a shared team artifact.

## Pattern 1: Git and Code Review

For individual prototyping or small-team review, Git is still the lowest-friction starting point. Modern GitHub and GitLab UIs can render notebook diffs cleanly, which helps a lot compared to a few years ago.

In practice, though, Git on raw `.ipynb` files still breaks down in older self-hosted Git instances or when two people edit the same notebook. Even changing one line of Python can trigger a 400-line diff because cell execution counts and embedded image outputs changed. Teams that rely on Git usually have to pair it with tooling like `nbstripout` (to strip outputs on commit) or Jupytext (to mirror notebooks as plain `.py` or Markdown files) so pull requests stay readable.

## Pattern 2: Real-Time Collaboration in JupyterLab

![JupyterLab RTC](@assets/images/jupyter/rtc.webp)
_JupyterLab real-time collaboration from the [official docs](https://jupyterlab-realtime-collaboration.readthedocs.io/en/latest/)_

JupyterLab offers the [jupyter_collaboration](https://jupyterlab-realtime-collaboration.readthedocs.io/en/latest/) extension for Google Docs-style real-time editing. Sharing a live notebook link works well for pair debugging or workshops, though passing around direct links without proper access control is a non-starter in regulated environments.

## Pattern 3: Self-Hosted JupyterHub on Kubernetes

For larger organizations, [JupyterHub](https://jupyterhub.readthedocs.io/) is usually the sweet spot. It spawns isolated, per-user JupyterLab containers on a shared Kubernetes cluster (typically managed via Helm charts), while keeping authentication, resource limits, and data access inside the company network.

Having maintained an internal JupyterHub deployment for ~200 daily users, the real value isn't just multi-user access—it's standardization. Everyone gets the same approved base images, internal package mirrors, and custom JupyterLab extensions without data ever leaving corporate infrastructure.

## Pattern 4: Hosted Third-Party Notebooks

Tools like Google Colab make sharing a notebook as easy as sending a URL, which is great for open-source demos, coursework, or quick personal experiments. For corporate data, though, hosted third-party notebooks are usually blocked by IT security policies—and rightly so when datasets contain customer or financial records.

## Choosing a Setup

If you're prototyping solo and only need an occasional review, Git plus stripped outputs keeps overhead low. Once dozens of analysts or engineers are sharing environments over sensitive data, a self-hosted JupyterHub cluster on Kubernetes gives you the auditability and environment consistency that ad-hoc local installs can't match.
