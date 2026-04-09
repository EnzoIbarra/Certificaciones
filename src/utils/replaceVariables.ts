export function replaceCertificateVariables(
  text: string,
  variables: Record<string, string | number | null | undefined>
): string {
  if (!text) return "";

  return text.replace(/\{([^}]+)\}/g, (match, key) => {
    const value = variables[key.trim()];
    return value !== undefined && value !== null ? String(value) : match;
  });
}
