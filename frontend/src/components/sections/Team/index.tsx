// Team ("The team behind MilePay"): 8x.life's #team scroll sequence. Each person's card grows
// to full screen with their name running past as a huge outlined marquee, the next person is
// revealed in their own tint, and the last card shrinks back into the team row.
// People, roles, photos and tints are in data.ts; the client part is TeamClient.tsx.
import { teamFont } from "./font";
import { TeamClient } from "./TeamClient";

export function Team() {
  return (
    <section id="team" aria-labelledby="team-title" className={`relative ${teamFont.variable}`}>
      <TeamClient />
    </section>
  );
}
