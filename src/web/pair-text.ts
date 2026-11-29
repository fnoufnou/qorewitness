/**
 * What `pair` prints. For a person: the setup link and the pairing code in plain
 * words. Without QW_UI_PUBLIC_URL (Docker Compose without install.sh) the link uses
 * localhost, with a line for opening it from another device.
 * --machine (install.sh): token=... and code=... , or "claimed".
 */
export function pairText(pairing: { token: string; code: string } | undefined, machine: boolean, publicUrl?: string): string {
  if (machine) return pairing ? `token=${pairing.token}\ncode=${pairing.code}\n` : "claimed\n";
  const base = publicUrl?.trim().replace(/\/+$/, "");
  const url = base || "http://localhost:8080";
  if (!pairing) return `\nQoreWitness already has a dashboard password. Open your dashboard:\n\n      ${url}\n\nForgot the password? Run this command again and add --new-password.\n\n`;
  const code = `${pairing.code.slice(0, 3)} ${pairing.code.slice(3)}`;
  return [
    "",
    "QoreWitness is ready. Open the setup in your browser:",
    "",
    `      ${url}/setup`,
    "",
    `      Pairing code:  ${code}`,
    "",
    base ? "" : "From a phone or another computer, use this computer's IP address instead of localhost.",
    `Or open this link: ${url}/setup?token=${pairing.token}`,
    "",
  ].filter((l, i, a) => !(l === "" && a[i - 1] === "")).join("\n") + "\n";
}
