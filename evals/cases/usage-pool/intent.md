Pooled usage limits. `collectLimitPools(accounts, now)` groups accounts by provider and pools the windows they
share into one bar with rounded `usedPercent` and `remainingPercent`, weighted by plan size when every plan is
known. Accounts are listed soonest reset first. The same readings always show the same percentages, however
the accounts are ordered.
