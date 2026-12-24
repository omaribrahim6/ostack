Finding the real program in a shell command. `programIndex(words)` takes a command already split into words and
returns the index of the program that actually runs, skipping wrappers (env, sudo, nice, nohup, exec, command,
builtin, timeout), their options with any values, and variable assignments. For `sudo -u bob python3 -c x` it
returns 3. It follows the GNU coreutils, sudo and bash option syntax for those wrappers.
