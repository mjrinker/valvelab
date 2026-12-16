import type { Metadata } from "next";
import PreferencesForm from "@/components/PreferencesForm";

export const metadata: Metadata = { title: "Preferences" };

export default function SettingsPage() {
  return (
    <div className="max-w-3xl space-y-4">
      <h1 className="text-3xl font-black">Preferences</h1>
      <PreferencesForm />
    </div>
  );
}
