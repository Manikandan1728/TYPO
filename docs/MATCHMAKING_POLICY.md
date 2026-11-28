# Matchmaking Policy & Widening Skill Ranges

## 1. Skill Widening Policy

To balance fair competition with short queue waiting times, Wordpace implements progressive skill-delta widening:

| Elapsed Search Time | Permitted Skill Difference ($\Delta$ WPM) |
|---------------------|-------------------------------------------|
| 0 – 15 seconds      | $\pm 15$ WPM                              |
| 15 – 30 seconds     | $\pm 25$ WPM                              |
| 30 – 45 seconds     | $\pm 40$ WPM                              |
| 45+ seconds         | $\pm 60$ WPM                              |

## 2. Starvation Prevention & FIFO Grouping

- Match candidate evaluation scans the queue ordered by `queuedAt` ascending (oldest searchers first).
- A searcher waiting longer than 45 seconds expands their search horizon to ensure they are matched with available players rather than lingering indefinitely in queue.
- If fewer than 2 compatible players are present, the player remains in queue with search timer intact.
