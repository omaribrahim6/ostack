Every exported function and const in `src/` now has a JSDoc comment directly above it. I added the 50 that were missing and left the 17 existing ones untouched. Nothing is committed.

- **Who did it:** Claude Haiku 5.5 (your cheap model) wrote the comments in two parallel parts. A second Haiku pass compared all 50 with the code and corrected 8.
- **Check:** I ran a script over every file in `src/`, and it printed `PASS 67 exports documented, no code changed`. It confirms that the diff only adds JSDoc lines.
- **Read myself:** I compared 10 of the new comments with their code (9 picked at random), and all 10 were accurate. I did not read the other 40. There are no tests or type checks in the repo to run.

The second pass also turned up some behavior you may not expect. The comments now describe it, and I left the code alone:
- **`formatHostForUrl`** puts brackets around any host with a colon, so `example.com:8080` becomes `[example.com:8080]`.
- **`isPublicFaviconHost`** returns true for `127.1`, because it treats it as a domain name.
- **`truncate`** doesn't respect a negative `maxLength`: `truncate("hello", -2)` returns `hel...`.

I haven't run these three myself. If any of them is unintended, the fix belongs in the code and the comment should change with it.
