/** Replaceable copy for sponsor / organizer / booth facades — swap via props from API later. */
export type EducationFairLobbyPlaceholders = {
  sponsorBoard1: string;
  sponsorBoard2: string;
  organizerLogo: string;
  boothTitle1: string;
  boothTitle2: string;
  boothTitle3: string;
};

export const DEFAULT_EDUCATION_FAIR_LOBBY_PLACEHOLDERS: EducationFairLobbyPlaceholders = {
  sponsorBoard1: 'Sponsor 1',
  sponsorBoard2: 'Sponsor 2',
  organizerLogo: 'Organizer Logo',
  boothTitle1: 'University A',
  boothTitle2: 'University B',
  boothTitle3: 'University C',
};

export function mergeEducationFairLobbyPlaceholders(
  partial?: Partial<EducationFairLobbyPlaceholders> | null
): EducationFairLobbyPlaceholders {
  return { ...DEFAULT_EDUCATION_FAIR_LOBBY_PLACEHOLDERS, ...(partial ?? {}) };
}
