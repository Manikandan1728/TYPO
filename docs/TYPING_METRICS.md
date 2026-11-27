# Wordpace — Typing Metrics & Consistency Calculation

## Standard Formulas

All performance metrics in Wordpace are calculated according to international touch-typing standards where **1 standard word = 5 characters** (including spaces and punctuation).

---

## 1. Speed Metrics

### Gross WPM (Raw Typing Speed)
Measures the unpenalized gross volume of mechanical keystrokes typed over elapsed time:
$$\text{Gross WPM} = \frac{\text{Total Characters Typed} / 5}{\text{Elapsed Minutes}}$$

If elapsed time is zero or total characters typed is zero, Gross WPM defaults safely to 0.

### Correct WPM (Effective Typing Speed)
Measures typing speed based strictly on correctly entered characters:
$$\text{Correct WPM} = \frac{\text{Correct Characters} / 5}{\text{Elapsed Minutes}}$$

### Net WPM (Accuracy-Penalized Speed)
Penalizes Gross WPM for any errors remaining uncorrected at the conclusion of the session:
$$\text{Net WPM} = \max\left(0, \text{Gross WPM} - \frac{\text{Uncorrected Errors}}{\text{Elapsed Minutes}}\right)$$

---

## 2. Accuracy Percentage

Calculates the percentage of valid inputs against total mechanical key presses:
$$\text{Accuracy \%} = \left(\frac{\text{Correct Character Inputs}}{\text{Total Character Inputs}}\right) \times 100$$

When no inputs have been typed yet, Accuracy defaults to 100%.

---

## 3. Rhythm Consistency Percentage

Typing consistency evaluates how evenly spaced and rhythmic a user's typing cadence is across time, utilizing rolling 1-second WPM snapshots.

Let $S = [w_1, w_2, \dots, w_n]$ be the series of rolling WPM measurements where $w_i > 0$:

1. Mean ($\mu$):
   $$\mu = \frac{1}{n} \sum_{i=1}^n w_i$$

2. Variance ($\sigma^2$):
   $$\sigma^2 = \frac{1}{n} \sum_{i=1}^n (w_i - \mu)^2$$

3. Standard Deviation ($\sigma$):
   $$\sigma = \sqrt{\sigma^2}$$

4. Coefficient of Variation ($CV$):
   $$CV = \frac{\sigma}{\mu}$$

5. Consistency Score:
   $$\text{Consistency \%} = \max\left(0, \min\left(100, (1 - CV) \times 100\right)\right)$$

A perfectly rhythmic typist produces $CV \approx 0 \implies \text{Consistency} \approx 100\%$. Erratic typing with large hesitations or frantic bursts produces high standard deviation and a correspondingly lower consistency score.

---

## 4. Character Weakness & Error Rate Analysis

Keystroke telemetry records each expected letter alongside the user's input:
$$\text{Error Rate}(c) = \frac{\text{Errors on Character } c}{\text{Total Attempts on Character } c}$$

Character weaknesses are mapped to the interactive QWERTY heatmap to pinpoint specific keys requiring targeted practice drills.
