export function localized(labels, language) {
  return labels?.[language === "te-IN" ? 1 : language === "hi-IN" ? 2 : 0] || "";
}
