/** Match Score as Ciepły terminal rule 3: muted mono, labelled "(pomocniczo)", never a chip or a colour. */
export function MatchScore({ score }: { score: number }) {
  return (
    <span className="ct-score match-score">
      Match {score} <span className="ct-score__note">(pomocniczo)</span>
    </span>
  );
}
