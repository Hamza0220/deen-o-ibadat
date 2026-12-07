/**
 * Text that may contain ﷺ: the sign is drawn in the Quran (Naskh) face at text size, because the Nastaliq
 * ligature is very tall and runs into the line below.
 */
export function WithSalawat({ text }: { text: string }) {
  const parts = text.split("ﷺ");
  return (
    <>
      {parts.map((part, i) => (
        <span key={i}>
          {part}
          {i < parts.length - 1 && <span className="salawat">ﷺ</span>}
        </span>
      ))}
    </>
  );
}
