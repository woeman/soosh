# Brief for judges

You are given `list.txt` (every shortlisted level with its idea and how its games went) and picture sheets of 12 levels. Look at every sheet. Score each level from 1 to 10 through your own lens only, using the whole range: about a tenth should get 9 or 10, about a fifth should get 3 or less, and 5 means fine but forgettable.

Write JSON to the path you are given: `{ "level-id": { "s": 7, "why": "at most 12 words" }, ... }` with every id in the list, plus `"_notes"`: up to 5 short sentences on the set as a whole, including near-duplicates that should not both be used.
