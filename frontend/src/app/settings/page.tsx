import { redirect } from "next/navigation";

// "/settings" has no content of its own: open the first section.
export default function SettingsPage() {
    redirect("/settings/personalization");
}