# Writing Metrics & Mathematical Formulas — Wordpace

This document formalizes the statistical calculations and metrics used across the Intelligent Writing Studio.

---

## 1. Distinction Between Typing Speed and Composition Speed

Wordpace treats free-form essay composition and fixed-passage typing as fundamentally different cognitive tasks:

- **Mechanical Typing Speed (Gross WPM)**: Measures motor velocity and keystroke frequency.
- **Composition Speed (Composition WPM)**: Measures original thought expression and structural essay generation over total session time.
- **Active Composition Speed (Active WPM)**: Measures composition rate strictly during active typing periods, eliminating thinking and planning pauses.

---

## 2. Mathematical Formulas

### Gross Typing WPM
Standard typing measurement based on 5 keystrokes per standard word:

$$\text{Gross WPM} = \frac{\text{charactersEntered} / 5}{\text{totalElapsedSeconds} / 60}$$

- If $\text{totalElapsedSeconds} \le 0$ or $\text{charactersEntered} \le 0$, $\text{Gross WPM} = 0$.
- $\text{charactersEntered}$ only counts characters produced via direct keyboard entry, excluding text inserted via paste operations.

### Composition WPM
Measures net words present in the active essay per total minute elapsed:

$$\text{Composition WPM} = \frac{\text{wordCount}}{\text{totalElapsedSeconds} / 60}$$

- If $\text{totalElapsedSeconds} \le 0$, $\text{Composition WPM} = 0$.

### Active Composition WPM
Measures net words present in the essay relative only to time spent actively typing:

$$\text{Active Composition WPM} = \frac{\text{wordCount}}{\text{activeWritingSeconds} / 60}$$

- If $\text{activeWritingSeconds} \le 0$, $\text{Active Composition WPM} = 0$.

### Idle Time
Time spent reflecting, planning, or reading prompts:

$$\text{idleSeconds} = \max(0, \text{totalElapsedSeconds} - \text{activeWritingSeconds})$$

### Word Target Completion Percentage
Progress toward the configured target:

$$\text{targetCompletionPercentage} = \min\left(100, \operatorname{round}\left(\frac{\text{wordCount}}{\text{wordTarget}} \times 100\right)\right)$$

If $\text{wordTarget} \le 0$, percentage defaults to 100%.

---

## 3. Text Counting Rules

- **Word Count**: Contiguous sequences of non-whitespace characters (`\S+`) matched via regular expression after trimming. Handles multiple consecutive spaces, tabs, and newlines accurately.
- **Character Count (Total)**: Length of the raw string including spaces (`text.length`).
- **Character Count (No Spaces)**: Length after stripping all whitespace (`text.replace(/\s/g, '').length`).
- **Paragraph Count**: Count of non-empty text blocks separated by one or more newlines (`\n+`).
- **Estimated Reading Time**: Calculated assuming a standard adult reading speed of 200 words per minute.

---

## 4. Sampling & Speed Trend Line

To render a real-time speed curve without performance degradation:
- Metrics are sampled every 5 seconds of elapsed time.
- Each sample records:
  $$\{ \text{timestamp}, \text{elapsedSeconds}, \text{wpm}, \text{wordCount} \}$$
- The SVG sparkline dynamically normalizes across $[0.9 \times \min(\text{wpm}), 1.15 \times \max(\text{wpm})]$ with smooth cubic stroke rendering.
