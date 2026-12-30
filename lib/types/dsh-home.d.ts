/**
 * Resolve the DSH home with the host's precedence: an explicit non-blank path,
 * then a non-blank `DSH_HOME`, then `~/.dsh`. A leading `~` expands to the OS
 * home and a relative value resolves against the process directory, matching
 * `resolveDshHome` in `@deepseek-ai/dsh-home-paths`.
 * @param configured - explicit home override, such as a test fixture directory.
 * @returns the absolute DSH home path.
 */
export declare function resolveDshHome(configured?: string): string;
