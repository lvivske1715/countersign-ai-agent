export type RelativePaths = {
  [key: string]: string | RelativePaths;
};

export type AbsoluteLinks<T extends RelativePaths> = {
  [K in keyof T]: T[K] extends RelativePaths ? AbsoluteLinks<T[K]> : string;
};

export function getLinksFromPaths<T extends RelativePaths>(
  paths: T,
  prefix = '',
): AbsoluteLinks<T> {
  const links: Record<string, unknown> = {};

  for (const [key, value] of Object.entries(paths)) {
    if (typeof value !== 'string') {
      links[key] = getLinksFromPaths(value, `${prefix}/${value.index}`);

      continue;
    }

    if (value === '/') {
      links[key] = '/';

      continue;
    }

    links[key] = key === 'index' ? prefix : `${prefix}/${value}`;
  }

  return links as AbsoluteLinks<T>;
}
