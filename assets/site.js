/*
  File: assets/site.js

  Description:
    Shared behaviour for the portfolio page: the "ask the assistant" demo, which shows the
    real answers the Voice RAG Assistant gave in its recorded evaluation run, entrance
    animations for the parts of each section, and an optional image swap for pages whose
    fixed picture follows the section in view.

  Libraries used:
    None. Plain browser JavaScript (IntersectionObserver, matchMedia).

  Created by: Srikar Tadakamalla
  Created date: 2026-11-26
  Updated by: Srikar Tadakamalla
  Updated date: 2026-12-29

  Change log:
    2026-12-29  Srikar Tadakamalla  Theme buttons (light and charcoal), remembered between visits.
    2026-11-26  Srikar Tadakamalla  First version.
*/
"use strict";

/* Recorded answers from the Voice RAG Assistant evaluation run (eval/results/answers.json).
   Times are measured on a CPU-only laptop with the local Llama 3.2 3B model. */
const RECORDED = [
  {
    q: "uh what's the grace period if I'm late paying my Acme premium?",
    a: "The grace period for paying Acme premium is 15 days.",
    source: "acme_home_insurance_policy.pdf, page 6",
    found: true, score: 7.30, retrieval: 907, total: 22024
  },
  {
    q: "How much is an outgoing international wire at Kova?",
    a: "An outgoing international wire at Kova costs 45 dollars.",
    source: "kova_bank_account_faq.md, How long do transfers and wires take?",
    found: true, score: 8.17, retrieval: 1098, total: 16244
  },
  {
    q: "hey does Kova charge overdraft fees?",
    a: "Kova does not charge overdraft fees on Everyday Checking, but if a debit card purchase or ATM withdrawal would overdraw the account, it is declined.",
    source: "kova_bank_account_faq.md, What happens if I spend more than my balance?",
    found: true, score: 9.45, retrieval: 1379, total: 17370
  },
  {
    q: "When do I need to file a police report after a theft?",
    a: "You must file a police report within 48 hours of discovering the theft.",
    source: "acme_claims_guide.md, Documents you will need",
    found: true, score: 6.57, retrieval: 1391, total: 16034
  },
  {
    q: "Does Acme home insurance pay for my dog's vet bills?",
    a: "I could not find that in the documents.",
    source: "None. The best passage scored below the evidence threshold, so the model was not called.",
    found: false, score: -1.95, retrieval: 1414, total: 1414
  }
];

/**
 * Function name: seconds
 * Purpose: Format a duration in milliseconds as seconds with one decimal.
 * Parameters: ms (number of milliseconds).
 * Returns: string such as "1.4 s".
 */
function seconds(ms) {
  return (ms / 1000).toFixed(1) + " s";
}

/**
 * Function name: setupDemo
 * Purpose: Wire the question buttons inside [data-demo] to show the matching recorded
 *          answer, its source and its timings. The first question is shown on load, so the
 *          section is complete without script interaction.
 * Parameters: none.
 * Returns: nothing.
 */
function setupDemo() {
  const root = document.querySelector("[data-demo]");
  if (!root) return;
  const buttons = root.querySelectorAll("[data-q]");
  const out = {
    q: root.querySelector("[data-out='q']"),
    a: root.querySelector("[data-out='a']"),
    source: root.querySelector("[data-out='source']"),
    verdict: root.querySelector("[data-out='verdict']"),
    score: root.querySelector("[data-out='score']"),
    retrieval: root.querySelector("[data-out='retrieval']"),
    total: root.querySelector("[data-out='total']")
  };
  const show = (i) => {
    const r = RECORDED[i];
    buttons.forEach((b, j) => b.setAttribute("aria-pressed", String(i === j)));
    out.q.textContent = r.q;
    out.a.textContent = r.a;
    out.source.textContent = r.source;
    out.verdict.textContent = r.found ? "Found in the documents" : "Not in the documents";
    out.verdict.dataset.found = String(r.found);
    out.score.textContent = r.score.toFixed(2);
    out.retrieval.textContent = seconds(r.retrieval);
    out.total.textContent = seconds(r.total);
    const panel = root.querySelector("[data-out-panel]");
    if (panel && !reduceMotion()) {
      panel.classList.remove("swap");
      void panel.offsetWidth;
      panel.classList.add("swap");
    }
  };
  buttons.forEach((b) => b.addEventListener("click", () => show(Number(b.dataset.q))));
  show(0);
}

/**
 * Function name: reduceMotion
 * Purpose: Tell whether the visitor asked the system for reduced motion.
 * Parameters: none.
 * Returns: boolean, true when motion should be reduced.
 */
function reduceMotion() {
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/**
 * Function name: setupReveal
 * Purpose: Give the parts of each section a staggered entrance (rise and fade) once, as the
 *          section enters the viewport. Content is visible without script; the hidden state
 *          is only applied after this function runs.
 * Parameters: none.
 * Returns: nothing.
 */
function setupReveal() {
  if (reduceMotion() || !("IntersectionObserver" in window)) return;
  const parts = document.querySelectorAll("[data-reveal]");
  parts.forEach((el) => el.classList.add("pre-reveal"));
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const group = e.target.closest("section, header, footer") || document.body;
      const siblings = [...group.querySelectorAll("[data-reveal].pre-reveal")];
      siblings.forEach((el, i) => {
        el.style.transitionDelay = `${i * 75}ms`;
        el.classList.remove("pre-reveal");
        io.unobserve(el);
      });
    });
  }, { rootMargin: "0px 0px -12% 0px" });
  parts.forEach((el) => io.observe(el));
}

/**
 * Function name: setupStageSwap
 * Purpose: For a page with a fixed picture ([data-stage]), show the picture that belongs to
 *          the section in view ([data-stage-key] on sections, [data-stage-img] on pictures).
 * Parameters: none.
 * Returns: nothing.
 */
function setupStageSwap() {
  const stage = document.querySelector("[data-stage]");
  if (!stage || !("IntersectionObserver" in window)) return;
  const imgs = stage.querySelectorAll("[data-stage-img]");
  const io = new IntersectionObserver((entries) => {
    entries.forEach((e) => {
      if (!e.isIntersecting) return;
      const key = e.target.dataset.stageKey;
      imgs.forEach((img) => img.classList.toggle("on", img.dataset.stageImg === key));
    });
  }, { rootMargin: "-45% 0px -45% 0px" });
  document.querySelectorAll("[data-stage-key]").forEach((s) => io.observe(s));
}

/**
 * Function name: setupTheme
 * Purpose: Wire the light and charcoal buttons and remember the choice. A small script in
 *          each page head applies the saved theme before the first paint.
 * Parameters: none.
 * Returns: nothing.
 */
function setupTheme() {
  const buttons = document.querySelectorAll("[data-theme-set]");
  const root = document.documentElement;
  const mark = () => {
    const now = root.dataset.theme || "light";
    buttons.forEach((b) => b.setAttribute("aria-pressed", String(b.dataset.themeSet === now)));
    const meta = document.querySelector("meta[name='theme-color']");
    if (meta) meta.content = getComputedStyle(root).getPropertyValue("--bg").trim();
  };
  buttons.forEach((b) => b.addEventListener("click", () => {
    root.dataset.theme = b.dataset.themeSet;
    try { localStorage.setItem("theme", b.dataset.themeSet); } catch (e) { /* storage blocked: applies to this visit only */ }
    mark();
  }));
  mark();
}

document.addEventListener("DOMContentLoaded", () => {
  setupTheme();
  setupDemo();
  setupReveal();
  setupStageSwap();
});
