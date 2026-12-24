export function getReadingTime(body: string): string {
  const cleaned = body
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/import\s+.*?from\s+["'].*?["'];?/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/[#*_`[\]()>-]/g, " ");
  const words = cleaned.trim().split(/\s+/).filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil(words / 200));
  return `${minutes} min read`;
}
