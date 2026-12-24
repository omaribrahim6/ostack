Find-in-thread search. `findThreadSearchOccurrences(text, query, lengths?)` returns the offset of every
non-overlapping match in the original text, and pushes each match's length to `lengths`.
Case is ignored. Any run of whitespace in the query matches any run in the text. Text that looks the same
on screen matches however its accents are encoded. Offsets and lengths refer to the source text.
