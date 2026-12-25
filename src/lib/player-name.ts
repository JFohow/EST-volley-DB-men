export function formatPlayerName(
  firstName: string,
  lastName: string,
  previousLastName?: string | null,
): string {
  const fullName = `${firstName} ${lastName}`;
  return previousLastName ? `${fullName} (${previousLastName})` : fullName;
}
