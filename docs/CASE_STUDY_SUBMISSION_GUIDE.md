# Case Study Submission Guide: Real-World Restorations

This guide outlines the process for transitioning ShelfKeep from synthetic lighthouse demos to real-world restoration case studies (Issue #6). As a privacy-first tool, we prioritize contributor trust and data sovereignty above all else.

## 1. The "Synthetic-First" Policy
ShelfKeep uses synthetic imagery (`assets/restoration-before.jpg` and `assets/restoration-after.jpg`) for default demos until **explicit, written permission** is secured for real family photos.
- **Why:** Family photos are high-sensitivity personal data.
- **The Goal:** Demonstrate ShelfKeep's ability to handle plastic-sheet glare, fold creases, and chemical fading without compromising contributor privacy.

## 2. Written Photo Permission & Release Template
Copy and send this to the contributor via email or DM. Store the affirmative reply privately (never commit personal contact info to the public repo).

```text
SUBJECT: Permission to use photo for ShelfKeep Case Study

I, [NAME], grant ShelfKeep (Good Enough Productions) permission to use the provided "Before" and "After" images for public demonstration purposes.

I understand and agree that:
1. The images will be used in a "Before/After" comparison slider on the ShelfKeep website.
2. Attribution: [Choose one: "Anonymous" / "First Name Only" / "Full Name: ____"].
3. I retain ownership of the original photo.
4. Takedown Right: I can request removal at any time, and the images will be removed within 48 hours.

[CONFIRM VIA REPLY: "I AGREE"]
```

## 3. Case Study Specifications
Target three restoration archetypes for `.restoration-showcase` in `index.html`:

- **Tab 1 — Magnetic Album Glare:** Plastic-sheet reflection hotspots and yellowed adhesive borders; remove milky glare while keeping paper/print texture.
- **Tab 2 — Fold Crease & Tear:** Creased snapshot recovery with **Identity-Lock QA** (facial features stay historically accurate, never beautified).
- **Tab 3 — Faded Color Cast:** 40-year magenta/cyan shift and shadow compression recovery.

## 4. Local Asset Rules (`connect-src 'none'`)
All images must remain local — **zero external URLs**.
- Path: `assets/cases/<slug>-before.jpg` and `assets/cases/<slug>-after.jpg`
- Dimensions: max `960px` wide
- Size: `<120 KB` per image
- Alt text: descriptive before/after summary

## 5. Configuration Schema
```json
{
  "caseStudies": [
    {
      "id": "magnetic-glare",
      "title": "Magnetic Album Glare",
      "description": "Neutralizing plastic-sheet reflections and adhesive yellowing.",
      "before": "assets/cases/glare-before.jpg",
      "after": "assets/cases/glare-after.jpg",
      "attribution": "Anonymous"
    },
    {
      "id": "fold-repair",
      "title": "Fold & Tear Recovery",
      "description": "Repairing physical emulsion loss with Identity-Lock QA.",
      "before": "assets/cases/tear-before.jpg",
      "after": "assets/cases/tear-after.jpg",
      "attribution": "First Name Only"
    },
    {
      "id": "color-cast",
      "title": "Faded Color Cast",
      "description": "Correcting magenta shift and shadow compression.",
      "before": "assets/cases/fade-before.jpg",
      "after": "assets/cases/fade-after.jpg",
      "attribution": "Anonymous"
    }
  ]
}
```
