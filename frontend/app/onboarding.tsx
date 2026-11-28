import { Redirect } from "expo-router";

// The onboarding starts immediately with the existing skin questionnaire.
export default function Onboarding() {
  return <Redirect href="/diagnostico" />;
}
