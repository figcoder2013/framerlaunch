export type ServiceType = "website" | "design";

/**
 * UI state shape (what the wizard collects).
 * NOTE: projectType + websiteUrl exist for compatibility but are hidden in UI.
 */
export type WizardFormState = {
  name: string;
  projectType: "new" | "redesign";
  websiteUrl: string;
  serviceTypes: ServiceType[];
  businessDescription: string;
  websiteStructure: "landing" | "multipage";
  features: string[];
  otherFeatures: string;
  contentAvailability: string;
  idealCustomer: string;
  referenceUrl: string;
  additionalNotes: string;
};

/**
 * Payload shape we send to backend (compatibility + new signal).
 * projectType stays stable; websiteUrl stays inert.
 */
export type WizardBackendPayload = Omit<WizardFormState, "projectType" | "websiteUrl"> & {
  projectType: "new" | "redesign";
  websiteUrl: string;
};

/**
 * Central adapter:
 * - Keeps backend contract stable
 * - Ensures projectType + websiteUrl are always safe
 * - Preserves new business intent: serviceTypes
 */
export const buildWizardPayload = (state: WizardFormState): WizardBackendPayload => {
  const normalizedServiceTypes = Array.from(
    new Set((state.serviceTypes || []).filter((v): v is ServiceType => v === "website" || v === "design"))
  );

  return {
    ...state,
    // Compatibility layer (non-negotiable)
    projectType: "new",
    websiteUrl: "",
    // Ensure signal is always clean
    serviceTypes: normalizedServiceTypes,
  };
};
