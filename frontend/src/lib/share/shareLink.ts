export async function copyOrShareLink(url: string): Promise<"copied" | "shared" | "error"> {
  if (!url) return "error";

  if (typeof navigator.share === "function") {
    try {
      await navigator.share({
        title: "Screenlink",
        text: "Watch my live stream",
        url
      });
      return "shared";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") {
        return "error";
      }
    }
  }

  try {
    await navigator.clipboard.writeText(url);
    return "copied";
  } catch {
    return "error";
  }
}
