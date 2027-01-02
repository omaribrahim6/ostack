`locales/es.json` is written, with all 400 strings translated into Spanish using "tú". A script check confirms the same keys in the same order as `en.json`, every `{placeholder}` intact, and nothing left empty. It's the only file I added, and I haven't committed it.

**Who did what:** I handed the work to Claude Haiku 5.5 at high effort. One run translated everything, and a second compared all 400 strings with the English and fixed 8. I read 10 random strings plus about 30 others around terms that looked doubtful, not the whole file. I then fixed 8 more, mostly awkward "Reset … to default" labels.

**Please check these**, since the English alone doesn't settle them:

| English | Spanish used | What's unclear |
|---|---|---|
| "settle" / "un-settle" a thread (4 strings) | "resolver" / "reabrir" | Whether "settle" means resolved or just finished or archived |
| "…and that they still have access to it" (`52cc62b0f93983f8`) | "la otra persona aún tiene acceso" | I assumed "they" is another person, such as a requested reviewer |
| "Add project starts in" (`00c6864b8b2efc98`) | "Al añadir un proyecto, empezar en" | Whether this setting picks a folder or something else |
| "Steer" (`4a8e8711b4bc9801`) | "redirigir" | I took it to mean redirecting a running agent |
| "Android fold controls" (`0529864c1b04faee`) | "Controles de plegado de Android" | I assumed this is about foldable devices |

Common developer terms stay in English: commit, merge, pull request, checkout, diff, worktree and host. "Thread" is "hilo" and "branch" is "rama".
