// Splits the trailing "(Former)" part produced by formatPlayerName so it can be dimmed.
const FORMER_NAME_PATTERN = /^(.+?) \((.+)\)$/;

export function PlayerName({ name }: { name: string }) {
  const match = FORMER_NAME_PATTERN.exec(name);
  if (!match) return <>{name}</>;

  return (
    <>
      {match[1]}{" "}
      <span className="font-normal text-slate-400">({match[2]})</span>
    </>
  );
}
