/**
 * The phone field's country codes and number check (docs/TRACKER.md F.3), on libphonenumber-js's
 * smallest data set. Loaded only when a form with a phone field comes near the screen or the field
 * is touched (`loadPhoneKit`), never with the page: the library is its own download, and a page
 * whose form asks for no phone never fetches it (Devagya, 27 Nov 2026: "shouldn't affect
 * performance").
 */

export type CountryOption = {
  /** The region code, posted as the field's country: `IN`. */
  value: string;
  /** What the list shows: "India +91". */
  label: string;
  /** What the closed field shows: "+91". */
  short: string;
  /** What typing in the list matches besides the label: the code with and without its plus. */
  keywords: string[];
  /** The last of the most-used codes at the head of the list: a rule follows it. */
  endsGroup?: boolean;
};

/**
 * The codes set at the head of the list (owner, 2 Dec 2026: "place the most popular countries at the
 * top"). ASSUMED, not measured: the studio's client markets (the US, the UK, Europe, India) and the
 * English-speaking markets beside them. Replace with the submissions' own top countries once there
 * is enough data to count.
 */
const POPULAR = ['US', 'GB', 'IN', 'CA', 'AU', 'DE', 'NL', 'IE', 'AE', 'SG'];

export type PhoneCheck = { valid: true; international: string } | { valid: false };

export type PhoneKit = {
  countries: CountryOption[];
  /** A number as typed, in the chosen country: valid, and how it is sent ("+44 7911 123456"). */
  check: (national: string, region: string) => PhoneCheck;
  /**
   * The most digits a number in the country can take as typed: its longest valid national number,
   * plus its trunk prefix when the digits start with it, since people type the 0 of 07911 out of
   * habit (owner,
   * 2 Dec 2026: a cap on what can be typed; a flat 10 would refuse real numbers in China, Germany
   * and India).
   */
  maxDigits: (region: string, digits?: string) => number | undefined;
  /**
   * The calling code the digits after a "+" begin with, once it is whole, and the countries that
   * share it, the main one first ("44" → GB, GG, IM, JE). Codes are prefix-free, so the first match
   * is the only one.
   */
  matchCode: (digits: string) => { code: string; regions: readonly string[] } | undefined;
  /**
   * Which of the countries sharing a code a whole national number belongs to (+1 613 … is Canada,
   * not the US), or undefined while it is not yet a valid number.
   */
  countryOf: (region: string, national: string) => string | undefined;
  /**
   * Digits as the country writes them, as they are typed (owner, 2 Dec 2026: "region based number
   * formatting"): "(415) 555-0123", "07911 123456", "98123 45678". Display only; what is sent is
   * the digits.
   */
  format: (digits: string, region: string) => string;
  /** A pasted international number ("+44 7911 123456"): its country and its national digits. */
  split: (pasted: string) => { region: string; national: string } | undefined;
};

let kit: Promise<PhoneKit> | undefined;

export function loadPhoneKit(): Promise<PhoneKit> {
  kit ??= import('libphonenumber-js/min').then((lib) => {
    const names = new Intl.DisplayNames(['en-GB'], { type: 'region' });
    const countries: CountryOption[] = lib
      .getCountries()
      .map((region) => {
        const code = `+${lib.getCountryCallingCode(region)}`;
        const name = names.of(region) ?? region;
        return {
          value: region,
          label: `${name} ${code}`,
          short: code,
          keywords: [code, code.slice(1), region],
        };
      })
      .sort((a, b) => a.label.localeCompare(b.label, 'en-GB'));
    /* The most-used codes first, a rule after them, then every country A to Z without them. */
    const first = POPULAR.map((region) =>
      countries.find((country) => country.value === region),
    ).filter((country): country is CountryOption => country !== undefined);
    const rest = countries.filter((country) => !POPULAR.includes(country.value));
    const last = first.at(-1);
    if (last) last.endsGroup = true;
    const metadata = new lib.Metadata();
    /** The country's trunk prefix ("0" in the UK), if it has one. */
    const nationalPrefix = (region: string): string => {
      metadata.selectNumberingPlan(region as never);
      /* nationalPrefix() is in the library but not in its types. */
      const plan = metadata.numberingPlan as
        (typeof metadata.numberingPlan & { nationalPrefix(): string | undefined }) | undefined;
      return plan?.nationalPrefix() ?? '';
    };
    return {
      countries: [...first, ...rest],
      format(digits, region) {
        if (!digits || !lib.isSupportedCountry(region)) return digits;
        const plain = new lib.AsYouType(region).input(digits);
        if (/\D/.test(plain)) return plain;
        /* Some countries' formats assume the trunk prefix (owner, 2 Dec 2026: a UK mobile typed
           without its 0, "7826136879", stayed bare). Format with the prefix, then take it off
           again: "7826 136879". Only where that keeps exactly the digits typed. */
        const prefix = nationalPrefix(region);
        if (!prefix || digits.startsWith(prefix)) return plain;
        const prefixed = new lib.AsYouType(region).input(prefix + digits);
        if (!prefixed.startsWith(prefix)) return plain;
        const shown = prefixed.slice(prefix.length).trimStart();
        return shown.replace(/\D/g, '') === digits ? shown : plain;
      },
      matchCode(digits) {
        /* countryCallingCodes() is in the library but not in its types. */
        const codes = (
          metadata as unknown as { countryCallingCodes(): Record<string, readonly string[]> }
        ).countryCallingCodes();
        for (let length = 1; length <= 3 && length <= digits.length; length += 1) {
          const code = digits.slice(0, length);
          const regions = codes[code];
          if (regions?.length) return { code, regions };
        }
        return undefined;
      },
      countryOf(region, national) {
        if (!national || !lib.isSupportedCountry(region)) return undefined;
        const number = lib.parsePhoneNumberFromString(
          `+${lib.getCountryCallingCode(region)}${national}`,
        );
        return number?.isValid() ? number.country : undefined;
      },
      maxDigits(region, digits = '') {
        if (!lib.isSupportedCountry(region)) return undefined;
        metadata.selectNumberingPlan(region as never);
        /* nationalPrefix() is in the library but not in its types. */
        const plan = metadata.numberingPlan as
          | (typeof metadata.numberingPlan & { nationalPrefix(): string | undefined })
          | undefined;
        const lengths = plan?.possibleLengths() ?? [];
        if (lengths.length === 0) return undefined;
        const prefix = plan?.nationalPrefix() ?? '';
        return Math.max(...lengths) + (prefix && digits.startsWith(prefix) ? prefix.length : 0);
      },
      check(national, region) {
        const number = lib.parsePhoneNumberFromString(national, region as never);
        return number?.isValid()
          ? { valid: true, international: number.formatInternational() }
          : { valid: false };
      },
      split(pasted) {
        if (!pasted.trim().startsWith('+')) return undefined;
        const number = lib.parsePhoneNumberFromString(pasted);
        return number?.country
          ? { region: number.country, national: String(number.nationalNumber) }
          : undefined;
      },
    };
  });
  return kit;
}
