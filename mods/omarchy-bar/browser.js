// terminal-browser in a Ghostty window, or the default browser where either program is missing.
// The login shell supplies the PATH that programs in the home folder are on; && and ; also work in fish.
const PAGE = "https://duckduckgo.com";
const OPEN = `command -v ghostty && command -v terminal-browser && exec ghostty -e terminal-browser ${PAGE}; exec xdg-open ${PAGE}`;

export const BROWSER = ["sh", "-c", `setsid -f "\${SHELL:-sh}" -lc "${OPEN}" >/dev/null 2>&1`];
