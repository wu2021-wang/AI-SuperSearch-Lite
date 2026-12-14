# NBA Recent Performance & Injury Collection Template V1.0

## Time standard
All schedule selection uses **Asia/Shanghai (北京时间)**, regardless of the device's local timezone. The eligible-game window is the current Beijing time through the following 24 hours.

If the schedule source fails, show the failure and last successful refresh time. Do not present cached fixtures as live without labeling them stale.

## Team selection
1. List NBA teams with a scheduled game in the next 24 hours.
2. Allow manual entry of a non-NBA team.
3. Label manually entered teams as `Custom team`.
4. If a custom team cannot be matched to a reliable public source, report the limitation instead of fabricating data.

## Workbook sheets

### 1. Team recent games
Collect the most recent 15 completed games, newest first.

| Field | Description |
|---|---|
| Team | Selected team |
| Game date | Source game date, displayed in Beijing time where conversion is applicable |
| Opponent | Opposing team |
| Points for | Team points |
| Points against | Opponent points |
| Rebounds | Team total rebounds |
| Assists | Team assists |
| Field goal % | Source-reported FG% |
| Three-point % | Source-reported 3P% |
| Offensive rebounds | Source-reported team offensive rebounds (supplemental) |
| Defensive rebounds | Source-reported team defensive rebounds (supplemental) |
| Steals | Source-reported team steals (supplemental) |
| Blocks | Source-reported team blocks (supplemental) |
| Turnovers | Source-reported team turnovers (supplemental) |
| Fouls | Source-reported team fouls (supplemental) |
| Free-throw % | Source-reported FT% (supplemental) |

### 2. Team injuries
Recommended fields: team, player, injury/status, body part (only if reported), source update time, source URL, and verification status.

### 3. Source audit
For each sourced value: source name, source URL, collection timestamp, source publication/update timestamp, extracted location, and verification status.

### 4. Collection completeness
Show expected records, collected records, missing fields, failed sources, conflicting values, and the final coverage percentage.

## Verification rules
- Missing values: `Unknown` / `待核验`; never estimate them.
- Conflicts: preserve each source's value and identify the conflict.
- Keep source-reported values separate from calculated values.
- Recent games means the team's latest 15 completed games, not the last 15 calendar days.
- Injury status is time-sensitive; always show when the source was last updated.
