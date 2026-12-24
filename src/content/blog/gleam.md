---
author: Garry Shi
pubDatetime: 2024-03-12T14:05:00Z
title: Spending time Reading on Functional Programming and Trying out Gleam
slug: functional-gleam
featured: false
personal: true
draft: false
tags:
  - software
  - learning
  - languages

description: First impressions of functional programming and trying out Gleam after coming from a mostly Java and imperative background.
---

## Preface

Most of my university coursework was rooted in object-oriented and imperative languages like Java, so I had very little hands-on experience with functional programming. After watching a [video by Theo](https://www.youtube.com/watch?v=_I-CSgoCgsk) covering Gleam's 1.0 release, I spent an evening after my internship reading up on the language and working through the basics.

![Gleam's Landing Page](@assets/images/gleam/gleam-webpage.webp)
_Gleam's landing page at [gleam.run](https://gleam.run/)_

Before installing anything, I checked discussions on Reddit and Hacker News. Compared to older functional languages like OCaml, Elixir, or Scala, Gleam is still young and has a smaller ecosystem of libraries and Stack Overflow answers. Even so, it runs on the Erlang BEAM VM (and compiles to JavaScript), and the syntax looked approachable enough to try without spending a whole weekend fighting tooling.

## Coming from Java to Functional Programming

Before jumping into code, I refreshed the core ideas behind functional programming. Textbooks usually trace it back to lambda calculus and mathematical functions, which sounds abstract until you write a few functions without mutating state.

The biggest mental shift for me was pure functions: given the same inputs, a function always returns the same output and doesn't touch external state. In Java, it's easy to mutate an object field three method calls deep and forget about it. Writing pure functions felt restrictive at first, but the payoff shows up immediately in unit testing—you don't need to mock half the world just to verify a helper function, and stateless functions are much safer to run concurrently.

## Notes from the Gleam Language Tour

I worked through the opening sections of the [Gleam Language Tour](https://tour.gleam.run/basics), and a few design choices stood out right away.

**Strict types without boilerplate.** Unlike Python's type hints (which are mainly for tooling and documentation unless you run a separate checker), Gleam is strictly statically typed at compile time. You can write explicit annotations like `let _first_name: String = "Garry"`, or leave them out and let the compiler infer the types for you. Either way, type mismatches fail before the program ever runs.

**Printing and debugging.** The standard `io` module separates `io.println` (which only accepts `String`) from `io.debug` (which inspects and prints arbitrary data types). Splitting those two feels pedantic for five minutes, then makes sense—you never accidentally stringify an internal struct into user-facing output.

**Helpful compiler warnings.** The compiler immediately flagged unused variables and type mismatches with clear messages, similar to what people praise about Rust and Elm. That feedback loop made experimenting in the browser tour much smoother than I expected.

**Immutable linked lists.** Gleam's built-in lists are immutable singly linked lists. Prepending to the front of a list is fast and cheap because existing tails are shared safely without copying, whereas random indexing or appending to the end isn't what they're built for.

I haven't built a full project in Gleam yet, but even a short evening with it made me more conscious of where I mutate state unnecessarily in TypeScript and Java. Next time I have a small CLI or concurrency experiment to try, I'd like to come back and finish the tour properly.
