const DIGITS = ["123456789", "١٢٣٤٥٦٧٨٩"]; // Western and Arabic-Indic: an Arabic keyboard types the second

// Which choice a pressed key picks, or null when the key is not one of the offered choices.
export function choiceIndexForKey(key: string, choiceCount: number): number | null {
  if (key.length !== 1) return null;
  for (const digits of DIGITS) {
    const index = digits.indexOf(key);
    if (index !== -1) return index < choiceCount ? index : null;
  }
  return null;
}
