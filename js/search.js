export function searchRecords(records, query, collectionId) {
  const normalizedQuery = query.trim().toLocaleLowerCase('ko-KR');

  return records.filter((record) => {
    const matchesCollection = !collectionId || record.collection === collectionId;
    if (!matchesCollection) return false;
    if (!normalizedQuery) return true;

    const searchableText = [
      record.title,
      record.creator,
      record.description,
      record.subjects?.join(' '),
      record.body
    ].filter(Boolean).join(' ').toLocaleLowerCase('ko-KR');

    return searchableText.includes(normalizedQuery);
  });
}
