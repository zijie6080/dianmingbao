/** 小班一人一点。大班按比例点亮，显示的真实人数始终由调用方提供。 */
export function AttendanceDots({ count, total }: { count: number; total: number }) {
  if (total <= 0) return null;
  const size = Math.min(120, total);
  const lit = count >= total ? size : Math.floor((size * count) / total);
  const target = Math.max(10, Math.ceil(Math.sqrt(size * 2)));
  const columns = Math.ceil(size / Math.ceil(size / target));
  return (
    <div className="attendance-dots" aria-hidden="true" style={{ gridTemplateColumns: `repeat(${columns},1fr)` }}>
      {Array.from({ length: size }, (_, i) => (
        <i key={i} data-lit={i < lit} />
      ))}
    </div>
  );
}
