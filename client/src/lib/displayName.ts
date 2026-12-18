const TITLE = /^(dr|prof)\.?\s+/i;

export function displayName(fullName: string) {
  const parts = fullName.trim().split(/\s+/);
  const title = fullName.match(TITLE)?.[0].trim();

  if (title && parts.length > 1) {
    return `${title.replace(/\.?$/, '.')} ${parts[parts.length - 1]}`;
  }

  return parts[0] ?? fullName;
}
