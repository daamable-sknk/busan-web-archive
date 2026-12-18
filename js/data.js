export async function loadArchive() {
  const [manifest, collections] = await Promise.all([
    fetchJson(new URL('../data/manifest.json', import.meta.url)),
    fetchJson(new URL('../data/collections.json', import.meta.url))
  ]);

  const records = await Promise.all(
    manifest.records.map(async (path) => parseRecord(
      await fetchText(new URL(`../data/${path}`, import.meta.url)),
      path
    ))
  );

  return { collections, records };
}

async function fetchJson(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} 파일을 불러오지 못했습니다.`);
  return response.json();
}

async function fetchText(url) {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`${url} 파일을 불러오지 못했습니다.`);
  return response.text();
}

function parseRecord(source, path) {
  const match = source.match(/^---\s*\n([\s\S]*?)\n---\s*\n?([\s\S]*)$/);
  if (!match) throw new Error(`${path}에 올바른 Front Matter가 없습니다.`);

  return { ...parseFrontMatter(match[1]), body: match[2].trim(), path };
}

function parseFrontMatter(frontMatter) {
  const result = {};
  let currentList = null;

  frontMatter.split('\n').forEach((line) => {
    const listItem = line.match(/^\s+-\s+(.+)$/);
    if (listItem && currentList) {
      result[currentList].push(listItem[1].trim());
      return;
    }

    const field = line.match(/^([\w-]+):\s*(.*)$/);
    if (!field) return;

    const [, key, value] = field;
    currentList = value === '' ? key : null;
    result[key] = value === '' ? [] : value.trim();
  });

  return result;
}
