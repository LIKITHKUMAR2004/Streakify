"use client";

export type IntegrationAdapter = {
  id: "calendar" | "google_fit" | "apple_health";
  label: string;
  status: "planned" | "ready_stub";
  description: string;
  connect: () => Promise<void>;
};

export const integrationAdapters: IntegrationAdapter[] = [
  {
    id: "calendar",
    label: "Calendar Integration",
    status: "ready_stub",
    description: "Prepare reminders/events export for Google Calendar or Apple Calendar.",
    connect: async () => {
      console.log("[integration] Calendar adapter stub invoked");
    },
  },
  {
    id: "google_fit",
    label: "Google Fit Integration",
    status: "planned",
    description: "Planned connector for steps/activity sync once backend OAuth is enabled.",
    connect: async () => {
      console.log("[integration] Google Fit adapter planned");
    },
  },
  {
    id: "apple_health",
    label: "Apple Health Integration",
    status: "planned",
    description: "Planned connector for HealthKit sync through mobile bridge.",
    connect: async () => {
      console.log("[integration] Apple Health adapter planned");
    },
  },
];
