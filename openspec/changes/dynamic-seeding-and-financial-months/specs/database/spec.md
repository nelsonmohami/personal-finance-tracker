## ADDED Requirements

### Requirement: User Financial Month Start Day Persistence
The `users` table SHALL persist `financial_month_start_day` as a non-null integer defaulting to `1` and constrained to `BETWEEN 1 AND 28`.

#### Scenario: Defaulting financial month start day for new and existing users
- **WHEN** a user record is created without specifying `financial_month_start_day`
- **THEN** PostgreSQL stores `financial_month_start_day = 1`.

#### Scenario: Rejecting out-of-range financial month start day
- **WHEN** an insert or update attempts to set `financial_month_start_day` to `0`, `29`, or `-1`
- **THEN** PostgreSQL rejects the statement via check constraint.

### Requirement: Dynamic Three-Month Starter Dataset Seeding
Starter dataset provisioning SHALL generate categorized and recurring transactions dynamically spanning the three months ending at the current clock timestamp rather than hardcoded 2024 dates.

#### Scenario: Seeding starter transactions relative to current date
- **WHEN** starter data provisioning runs at timestamp `T`
- **THEN** all seeded transaction timestamps fall within the 3-month window ending at `T`, the latest seeded transaction is at or near `T`, and seeded recurring bills include Paid, Due Soon, and Upcoming items relative to `T`.
