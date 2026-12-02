// Content for the closing "Get started" section.

export const closing = {
  title: "Start your next milestone safely.",
  body: "Free to start. The client locks the money, the freelancer gets paid on approval.",
  buttons: [
    {
      label: "I'm a client",
      href: "/signup?role=client",
      trackingId: "button-hiring-(closing)",
      variant: "primary",
    },
    {
      label: "I'm a freelancer",
      href: "/signup?role=freelancer",
      trackingId: "button-freelancer-(closing)",
      variant: "secondary",
    },
  ],
  secondary: {
    lead: "Just looking?",
    label: "Open a demo account",
    href: "/signin",
    trackingId: "button-demo-account-(closing)",
  },
} as const;
