Classifying GitLab CLI failures. `classifyGlabFailure(stderr)` reads what `glab` printed when it exited with an
error. It returns "authentication" when the user has to sign in again, "not-found" when GitLab says the project
or merge request does not exist, and null for every other failure, such as a network error. The UI tells the
user the item is gone when this returns "not-found".
