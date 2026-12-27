export function currentMessage(
  session: { messageId?: number; expires?: number } | undefined,
  id?: number,
) {
  return (
    !!id && session?.messageId === id && (session.expires ?? 0) > Date.now()
  );
}
