# Casual Skill Estimation Policy

## 1. Formula & Outlier Rejection

Wordpace derives a casual skill rating using the median of recent verified correct WPM values from the database:

$$\text{Estimated WPM} = \text{Median}\left(\{ \text{correctWpm}_i \mid 10 < \text{correctWpm}_i < 300 \}\right)$$

- **Outlier Filtering**: Any race records below 10 WPM (idle) or above 300 WPM (anomalies) are filtered out.
- **Median vs Mean**: Median is chosen to eliminate distortion from occasional interrupted runs or typing errors.
- **New User Baseline**: New users with zero historical sessions receive a neutral estimate of `55 WPM` with confidence `0.1`, ensuring fair matchmaking without punishing new racers.
- **Confidence Scaling**:
  $$\text{Confidence} = \min(1.0, 0.2 + (\text{sampleCount} \times 0.08))$$
